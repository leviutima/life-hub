import glob
import json
import os
import re
import shutil
import socket
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

POLL_SECONDS = 2
MEASURE_SECONDS = 5
RETRY_SECONDS = 5
PHYSICAL_NETWORK = ('en', 'eth', 'wl', 'ww')
SLOT = re.compile(r'-(blue|green)$')
ENVIRONMENT_SUFFIX = re.compile(r'[-_](production|prod)$')


def log(message):
    print(message, flush=True)


def run(*command, timeout=20):
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=timeout, errors='replace')
    except (OSError, subprocess.TimeoutExpired):
        return ''
    return result.stdout if result.returncode == 0 else ''


def read(path):
    try:
        with open(path) as file:
            return file.read()
    except OSError:
        return ''


def iso(seconds):
    moment = datetime.fromtimestamp(seconds, timezone.utc)
    return moment.isoformat(timespec='milliseconds').replace('+00:00', 'Z')


def magic_packet(mac):
    address = bytes.fromhex(re.sub(r'[^0-9A-Fa-f]', '', mac))
    if len(address) != 6:
        raise ValueError('The MAC address must have 6 bytes')
    return b'\xff' * 6 + address * 16


def wake(mac, broadcast, port=9):
    packet = magic_packet(mac)
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sender:
        sender.setsockopt(socket.SOL_SOCKET, socket.SO_BROADCAST, 1)
        for _ in range(3):
            sender.sendto(packet, (broadcast, port))
            time.sleep(0.2)


class Rate:
    def __init__(self):
        self._last = {}

    def per_second(self, key, total, now):
        before = self._last.get(key)
        self._last[key] = (now, total)
        if not before or now <= before[0] or total < before[1]:
            return 0
        return (total - before[1]) / (now - before[0])


def service_state(container):
    state = container['State']
    health = (state.get('Health') or {}).get('Status', '')
    if state['Restarting']:
        return 'unhealthy'
    if not state['Running']:
        return 'stopped'
    return health if health in ('starting', 'unhealthy') else 'running'


def read_applications(containers, memory_of=lambda container: None):
    projects = {}
    for container in containers:
        labels = container['Config'].get('Labels') or {}
        if labels.get('com.docker.compose.oneoff') == 'True':
            continue
        project = labels.get('com.docker.compose.project') or container['Name'].lstrip('/')
        projects.setdefault(project, []).append((labels, container))
    applications = []
    for project, members in sorted(projects.items()):
        services, version = [], None
        named = [
            (labels.get('com.docker.compose.service') or container['Name'].lstrip('/'), labels, container)
            for labels, container in members
        ]
        running = {SLOT.sub('', name) for name, _, container in named if container['State']['Running']}
        for name, labels, container in sorted(named, key=lambda item: item[0]):
            base, state = SLOT.sub('', name), service_state(container)
            finished = (
                container['State']['ExitCode'] == 0
                and container['HostConfig']['RestartPolicy']['Name'] in ('', 'no')
            )
            if state == 'stopped' and (finished or (base != name and base in running)):
                continue
            if state != 'stopped':
                version = version or (labels.get('org.opencontainers.image.revision') or '')[:7] or None
            services.append({'name': base, 'state': state, 'memoryBytes': memory_of(container)})
        name = ENVIRONMENT_SUFFIX.sub('', project).replace('-', ' ').replace('_', ' ').title()
        if services:
            applications.append({'name': name[:100], 'version': version, 'services': services[:50]})
    return applications[:50]


def container_memory(container):
    if not container['State']['Running']:
        return None
    base = f"/sys/fs/cgroup/system.slice/docker-{container['Id']}.scope"
    current = read(f'{base}/memory.current').strip()
    if not current:
        return None
    stat = dict(line.split() for line in read(f'{base}/memory.stat').strip().split('\n') if line)
    return max(int(current) - int(stat.get('inactive_file', 0)), 0)


class Server:
    def __init__(self, backup_unit):
        self._backup_unit = backup_unit
        self._cpu = None
        self._rate = Rate()

    def measure(self):
        now = time.monotonic()
        memory = dict(line.split(':') for line in read('/proc/meminfo').strip().split('\n') if ':' in line)
        amount = lambda name: int(memory.get(name, '0').split()[0]) * 1024
        disk = shutil.disk_usage('/')
        received, sent = self._network()
        return {
            'hostname': socket.gethostname()[:100],
            'uptimeSeconds': float((read('/proc/uptime') or '0').split()[0]),
            'cpuPercent': self._cpu_percent(),
            'load': float((read('/proc/loadavg') or '0').split()[0]),
            'memory': {'usedBytes': amount('MemTotal') - amount('MemAvailable'), 'totalBytes': amount('MemTotal')},
            'disk': {'usedBytes': disk.used, 'totalBytes': disk.used + disk.free},
            'network': {
                'receivedPerSecond': self._rate.per_second('received', received, now),
                'sentPerSecond': self._rate.per_second('sent', sent, now),
            },
            'temperatureCelsius': self._temperature(),
            'battery': self._battery(),
            'lastBackupAt': self._last_backup(),
            'applications': self._applications(),
        }

    def _cpu_percent(self):
        fields = [int(value) for value in read('/proc/stat').split('\n')[0].split()[1:9]]
        idle, total = fields[3] + fields[4], sum(fields)
        before, self._cpu = self._cpu, (idle, total)
        if not before or total <= before[1]:
            return 0
        return min(100, max(0, 100 * (1 - (idle - before[0]) / (total - before[1]))))

    def _network(self):
        totals = [0, 0]
        for line in read('/proc/net/dev').split('\n')[2:]:
            name, _, values = line.partition(':')
            fields = values.split()
            if name.strip().startswith(PHYSICAL_NETWORK) and len(fields) >= 9:
                totals = [totals[0] + int(fields[0]), totals[1] + int(fields[8])]
        return totals

    def _temperature(self):
        sensors = {read(f'{path}/name').strip(): path for path in glob.glob('/sys/class/hwmon/hwmon*')}
        path = next((sensors[name] for name in ('k10temp', 'coretemp', 'cpu_thermal') if name in sensors), None)
        reading = read(f'{path}/temp1_input').strip() if path else ''
        return int(reading) / 1000 if reading.isdigit() else None

    def _battery(self):
        for path in glob.glob('/sys/class/power_supply/BAT*'):
            level = read(f'{path}/capacity').strip()
            if level.isdigit():
                charging = read(f'{path}/status').strip() != 'Discharging'
                return {'percent': min(100, int(level)), 'charging': charging}
        return None

    def _last_backup(self):
        if not self._backup_unit:
            return None
        output = run(
            'systemctl', 'show', self._backup_unit, '--timestamp=unix',
            '-p', 'ExecMainExitTimestamp', '-p', 'Result',
        )
        values = dict(line.split('=', 1) for line in output.split('\n') if '=' in line)
        finished = values.get('ExecMainExitTimestamp', '').lstrip('@')
        return iso(int(finished)) if finished.isdigit() and values.get('Result') == 'success' else None

    def _applications(self):
        ids = run('docker', 'ps', '-aq', '--no-trunc').split()
        try:
            containers = json.loads(run('docker', 'inspect', *ids) or '[]') if ids else []
        except ValueError:
            containers = []
        return read_applications(containers, container_memory)


class LifeHub:
    def __init__(self, url, issuer, client_id, client_secret):
        self._url = url.rstrip('/')
        self._token_url = f"{issuer.rstrip('/')}/protocol/openid-connect/token"
        self._credentials = {'client_id': client_id, 'client_secret': client_secret}
        self._token, self._expires = '', 0

    def post(self, path, body=None):
        try:
            return self._send(path, body)
        except urllib.error.HTTPError as error:
            if error.code != 401:
                raise
            self._token = ''
            return self._send(path, body)

    def _send(self, path, body):
        request = urllib.request.Request(
            f'{self._url}{path}',
            data=json.dumps(body or {}).encode(),
            headers={'Authorization': f'Bearer {self._access_token()}', 'Content-Type': 'application/json'},
            method='POST',
        )
        with urllib.request.urlopen(request, timeout=10) as answer:
            content = answer.read()
        return json.loads(content) if content else None

    def _access_token(self):
        if not self._token or time.monotonic() >= self._expires:
            form = urllib.parse.urlencode({'grant_type': 'client_credentials', **self._credentials}).encode()
            with urllib.request.urlopen(self._token_url, data=form, timeout=10) as answer:
                granted = json.load(answer)
            self._token = granted['access_token']
            self._expires = time.monotonic() + max(granted['expires_in'] - 30, 5)
        return self._token


class Agent:
    def __init__(self, hub, server, turn_on):
        self._hub, self._server, self._turn_on = hub, server, turn_on
        self._measured = None

    def step(self, now):
        if self._measured is None or now - self._measured >= MEASURE_SECONDS:
            self._hub.post('/agents/server/measurements', self._server.measure())
            self._measured = now
        command = (self._hub.post('/agents/server/commands/next') or {}).get('command')
        if command and command['action'] == 'WAKE':
            self._wake(command['id'])

    def _wake(self, command_id):
        try:
            self._turn_on()
            succeeded = True
            log('The computer was told to turn on')
        except (OSError, ValueError) as error:
            succeeded = False
            log(f'Could not turn the computer on: {error}')
        self._hub.post(f'/agents/server/commands/{command_id}/result', {'succeeded': succeeded})


def main():
    env = os.environ
    mac, broadcast = env['LIFEHUB_PC_MAC'], env['LIFEHUB_BROADCAST']
    magic_packet(mac)
    dry_run = env.get('LIFEHUB_DRY_RUN', '') == '1'
    turn_on = (lambda: log('Dry run: nothing was sent')) if dry_run else (lambda: wake(mac, broadcast))
    agent = Agent(
        LifeHub(env['LIFEHUB_URL'], env['LIFEHUB_ISSUER'], env['LIFEHUB_CLIENT_ID'], env['LIFEHUB_CLIENT_SECRET']),
        Server(env.get('LIFEHUB_BACKUP_UNIT', '')),
        turn_on,
    )
    log('Agent started' + (' in dry run' if dry_run else ''))
    failing = False
    while True:
        try:
            agent.step(time.monotonic())
            if failing:
                log('Life Hub answers again')
            failing = False
            time.sleep(POLL_SECONDS)
        except (OSError, ValueError, KeyError) as error:
            if not failing:
                log(f'Life Hub does not answer: {error}')
            failing = True
            time.sleep(RETRY_SECONDS)


if __name__ == '__main__':
    main()
