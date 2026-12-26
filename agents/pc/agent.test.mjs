import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./agent.ps1', import.meta.url))

async function runAgent({ polls, countdown = 30, heartbeat, refuse = 0 }) {
  const folder = await mkdtemp(join(tmpdir(), 'life-hub-agent-'))
  const requests = []
  let beats = 0
  let tokens = 0
  let refusals = refuse
  const server = createServer(async (request, response) => {
    let body = ''
    for await (const chunk of request) body += chunk
    requests.push({ path: request.url, body, authorization: request.headers.authorization })
    const send = (status, value) => {
      response.writeHead(status, { 'Content-Type': 'application/json' })
      response.end(value === undefined ? undefined : JSON.stringify(value))
    }
    if (request.url.endsWith('/token')) {
      tokens += 1
      return send(200, { access_token: `token-${tokens}`, expires_in: 300 })
    }
    if (refusals > 0) {
      refusals -= 1
      return send(401, {})
    }
    if (request.url === '/agents/pc/heartbeat') {
      beats += 1
      return send(200, { command: null, canceled: false, ...heartbeat(beats) })
    }
    send(204)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}`
  const config = join(folder, 'config.json')
  const log = join(folder, 'agent.log')
  await writeFile(
    config,
    JSON.stringify({
      url,
      issuer: `${url}/realms/life-hub`,
      clientId: 'pc',
      clientSecret: 'secret',
      dryRun: true,
    }),
  )
  try {
    const code = await new Promise((resolve, reject) => {
      const child = spawn(
        'powershell.exe',
        [
          '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script,
          '-ConfigPath', config, '-LogPath', log, '-MaxPolls', String(polls),
          '-PollMilliseconds', '100', '-CountdownSeconds', String(countdown),
        ],
        { stdio: 'inherit' },
      )
      child.on('error', reject)
      child.on('exit', resolve)
    })
    assert.equal(code, 0)
    return { requests, log: await readFile(log, 'utf8') }
  } finally {
    server.close()
    await rm(folder, { recursive: true, force: true })
  }
}

const beatsOf = (requests) =>
  requests.filter(({ path }) => path.endsWith('heartbeat')).map(({ body }) => JSON.parse(body))
const results = (requests) => requests.filter(({ path }) => path.endsWith('/result'))
const command = (action) => ({ command: { id: 'c1', action } })

test('says the computer is on, with one token for many heartbeats', async () => {
  const { requests } = await runAgent({ polls: 3, heartbeat: () => ({}) })
  const beats = beatsOf(requests)
  assert.equal(beats.length, 3)
  assert.ok(beats[0].name.length > 0)
  assert.ok(beats[0].uptimeSeconds > 0)
  assert.equal(requests.filter(({ path }) => path.endsWith('/token')).length, 1)
})

test('counts down, keeps saying which command is running and reports it', async () => {
  const { requests, log } = await runAgent({
    polls: 4,
    countdown: 5,
    heartbeat: (beat) => (beat === 1 ? command('SHUTDOWN') : {}),
  })
  assert.match(log, /would run shutdown \/s \/t 5/)
  assert.equal(beatsOf(requests)[1].runningCommandId, 'c1')
  assert.deepEqual(results(requests).map(({ path, body }) => [path, JSON.parse(body)]), [
    ['/agents/pc/commands/c1/result', { succeeded: true }],
  ])
})

test('restarts when asked to restart', async () => {
  const { log } = await runAgent({
    polls: 1,
    heartbeat: () => command('RESTART'),
  })
  assert.match(log, /would run shutdown \/r/)
})

test('stops the countdown when the app cancels', async () => {
  const { requests, log } = await runAgent({
    polls: 4,
    heartbeat: (beat) =>
      beat === 1 ? command('SHUTDOWN') : beat === 2 ? { canceled: true } : {},
  })
  assert.match(log, /would run shutdown \/a/)
  assert.equal(results(requests).length, 0)
  assert.equal(beatsOf(requests)[2].runningCommandId, undefined)
})

test('ignores an action it does not know', async () => {
  const { requests, log } = await runAgent({ polls: 2, heartbeat: () => command('FORMAT') })
  assert.doesNotMatch(log, /would run/)
  assert.equal(results(requests).length, 0)
})

test('gets a new token when the old one is refused', async () => {
  const { requests } = await runAgent({ polls: 1, refuse: 1, heartbeat: () => ({}) })
  assert.equal(requests.at(-1).authorization, 'Bearer token-2')
})
