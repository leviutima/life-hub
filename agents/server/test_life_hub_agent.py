import json
import threading
import unittest
import urllib.error
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest import mock

import life_hub_agent as agent


def container(service, project='gatehouse-production', running=True, code=0, restart='unless-stopped', health='healthy', revision=''):
    return {
        'Id': service,
        'Name': f'/{project}-{service}-1',
        'State': {
            'Running': running,
            'Restarting': False,
            'ExitCode': code,
            'Health': {'Status': health},
        },
        'Config': {
            'Labels': {
                'com.docker.compose.project': project,
                'com.docker.compose.service': service,
                'org.opencontainers.image.revision': revision,
            }
        },
        'HostConfig': {'RestartPolicy': {'Name': restart}},
    }


class MagicPacket(unittest.TestCase):
    def test_has_six_ff_and_the_address_sixteen_times(self):
        packet = agent.magic_packet('AA-BB-CC-DD-EE-01')
        self.assertEqual(packet, b'\xff' * 6 + bytes.fromhex('AABBCCDDEE01') * 16)

    def test_refuses_an_incomplete_address(self):
        with self.assertRaises(ValueError):
            agent.magic_packet('AA-BB')


class Applications(unittest.TestCase):
    def test_groups_by_project_and_hides_the_resting_slot_and_finished_jobs(self):
        found = agent.read_applications([
            container('backend-green', revision='af5930b666484e'),
            container('backend-blue', running=False, health='unhealthy', revision='0b8ff13'),
            container('migrate', running=False, restart='no'),
            container('postgres'),
        ])
        self.assertEqual(found, [{
            'name': 'Gatehouse',
            'version': 'af5930b',
            'services': [
                {'name': 'backend', 'state': 'running', 'memoryBytes': None},
                {'name': 'postgres', 'state': 'running', 'memoryBytes': None},
            ],
        }])

    def test_shows_what_stopped_or_is_not_healthy(self):
        [app] = agent.read_applications([
            container('api', project='shop', health='unhealthy'),
            container('worker', project='shop', running=False, code=1),
        ])
        self.assertEqual([service['state'] for service in app['services']], ['unhealthy', 'stopped'])


class Rates(unittest.TestCase):
    def test_measures_the_difference_and_ignores_a_counter_that_went_back(self):
        rate = agent.Rate()
        self.assertEqual(rate.per_second('x', 100, 1), 0)
        self.assertEqual(rate.per_second('x', 300, 3), 100)
        self.assertEqual(rate.per_second('x', 10, 4), 0)


class FakeLifeHub(BaseHTTPRequestHandler):
    def do_POST(self):
        body = self.rfile.read(int(self.headers['Content-Length'])).decode()
        self.server.requests.append((self.path, self.headers.get('Authorization'), body))
        status, answer = self.server.answers(self.path)
        content = json.dumps(answer).encode() if answer is not None else b''
        self.send_response(status)
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def log_message(self, *_):
        pass


class Communication(unittest.TestCase):
    def setUp(self):
        self.web = HTTPServer(('127.0.0.1', 0), FakeLifeHub)
        self.web.requests = []
        self.command = None
        self.refusals = 0
        self.tokens = 0
        self.web.answers = self.answer
        threading.Thread(target=self.web.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{self.web.server_port}'
        self.hub = agent.LifeHub(url, f'{url}/realms/life-hub', 'server', 'secret')
        self.addCleanup(self.web.server_close)
        self.addCleanup(self.web.shutdown)

    def answer(self, path):
        if path.endswith('/token'):
            self.tokens += 1
            return 200, {'access_token': f'token-{self.tokens}', 'expires_in': 300}
        if self.refusals:
            self.refusals -= 1
            return 401, {}
        if path.endswith('/next'):
            command, self.command = self.command, None
            return 200, {'command': command, 'canceled': False}
        return 204, None

    def paths(self):
        return [path for path, _, _ in self.web.requests]

    def agent(self, turn_on):
        server = mock.Mock()
        server.measure.return_value = {'cpuPercent': 1}
        return agent.Agent(self.hub, server, turn_on)

    def test_measures_every_five_seconds_and_polls_every_time(self):
        subject = self.agent(mock.Mock())
        for now in (0, 2, 4, 6):
            subject.step(now)
        self.assertEqual(self.paths().count('/agents/server/measurements'), 2)
        self.assertEqual(self.paths().count('/agents/server/commands/next'), 4)
        self.assertEqual(self.tokens, 1)

    def test_turns_the_computer_on_once_and_reports_it(self):
        turn_on = mock.Mock()
        self.command = {'id': 'c1', 'action': 'WAKE'}
        subject = self.agent(turn_on)
        subject.step(0)
        subject.step(2)
        turn_on.assert_called_once_with()
        self.assertIn(
            ('/agents/server/commands/c1/result', 'Bearer token-1', '{"succeeded": true}'),
            self.web.requests,
        )

    def test_reports_the_failure_to_send(self):
        self.command = {'id': 'c1', 'action': 'WAKE'}
        self.agent(mock.Mock(side_effect=OSError('no network'))).step(0)
        self.assertEqual(self.web.requests[-1][2], '{"succeeded": false}')

    def test_gets_a_new_token_when_the_old_one_is_refused(self):
        self.refusals = 1
        self.hub.post('/agents/server/measurements', {})
        self.assertEqual(self.web.requests[-1][1], 'Bearer token-2')

    def test_does_not_insist_when_the_new_token_is_refused_too(self):
        self.refusals = 2
        with self.assertRaises(urllib.error.HTTPError):
            self.hub.post('/agents/server/measurements', {})


if __name__ == '__main__':
    unittest.main()
