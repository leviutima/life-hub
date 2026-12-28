import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ConfigService } from '@nestjs/config';
import { ForwardHistoryUseCase } from '../src/modules/history-forwarding/application/use-cases/forward-history.use-case.js';
import { TestApp } from './support/test-app.js';

interface Item {
  id?: string;
  type?: string;
  name?: string;
  at: string;
}

class FakeAssistant {
  registrations = 0;
  tokens = 0;
  items: Item[] = [];
  statuses: number[] = [];
  private known = false;
  private server: Server | null = null;

  async start(): Promise<string> {
    this.server = createServer((request, response) => {
      let text = '';
      request.on('data', (chunk: Buffer) => (text += chunk.toString()));
      request.on('end', () => {
        const [status, body] = this.answer(
          request.url ?? '',
          text,
          request.headers.authorization,
        );
        response.writeHead(status, { 'Content-Type': 'application/json' });
        response.end(status === 204 ? undefined : JSON.stringify(body));
      });
    });
    await new Promise<void>((done) =>
      this.server!.listen(0, '127.0.0.1', done),
    );
    return `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  stop(): Promise<void> {
    return new Promise((done) => this.server!.close(() => done()));
  }

  forget(): void {
    this.known = false;
    this.items = [];
  }

  private answer(
    url: string,
    text: string,
    authorization?: string,
  ): [number, unknown] {
    if (url.endsWith('/token')) {
      this.tokens += 1;
      return [200, { access_token: `t${this.tokens}`, expires_in: 300 }];
    }
    const forced = this.statuses.shift();
    if (forced) {
      return [forced, {}];
    }
    if (authorization !== `Bearer t${this.tokens}`) {
      return [401, {}];
    }
    if (url === '/v1/services/life-hub') {
      this.known = true;
      this.registrations += 1;
      return [204, null];
    }
    if (!this.known) {
      return [409, {}];
    }
    const body = JSON.parse(text) as { events?: Item[]; measurements?: Item[] };
    this.items.push(...(body.events ?? []), ...(body.measurements ?? []));
    return [200, { added: 1, repeated: 0, rejected: [] }];
  }
}

describe('History forwarding (e2e)', () => {
  const assistant = new FakeAssistant();
  let app: TestApp;
  let url: string;
  let forward: ForwardHistoryUseCase;

  const types = () => assistant.items.flatMap(({ type }) => type ?? []);
  const record = (
    id: string,
    version: number,
    changes: { kind?: string; owner?: string; title?: string } = {},
  ) => ({
    owner: changes.owner ?? 'ana',
    kind: changes.kind ?? 'task',
    id,
    version,
    editedAt: app.clock.now(),
    data: {
      title: changes.title ?? id,
      createdAt: app.clock.now().toISOString(),
    },
  });

  beforeAll(async () => {
    url = await assistant.start();
    app = await TestApp.start();
    const config = app.app.get(ConfigService);
    config.set('LIFEHUB_ISSUER', url);
    config.set('LIFEHUB_ASSISTANT_URL', url);
    config.set('LIFEHUB_ASSISTANT_CLIENT_SECRET', 'test-secret');
    config.set('LIFEHUB_ASSISTANT_OWNER', 'ana');
    forward = app.app.get(ForwardHistoryUseCase);
  });

  beforeEach(async () => {
    await app.prisma.record.deleteMany();
    await app.prisma.serverMeasurement.deleteMany();
    await app.prisma.computerPresence.deleteMany();
    await app.prisma.forwardingCursor.deleteMany();
    await app.prisma.outgoingEvent.deleteMany();
    assistant.items = [];
    assistant.statuses = [];
  });

  afterAll(async () => {
    await app.close();
    await assistant.stop();
  });

  it('sends only what belongs to the owner, once, and never impulses', async () => {
    await app.prisma.record.createMany({
      data: [
        record('t1', 1),
        record('i1', 2, { kind: 'impulse', title: 'segredo' }),
        record('e1', 3, { kind: 'impulse_entry' }),
        record('t2', 1, { owner: 'bia' }),
      ],
    });
    await forward.execute();
    await forward.execute();
    expect(types()).toEqual(['task.created']);
    expect(JSON.stringify(assistant.items)).not.toMatch(/segredo|t2/);
  });

  it('sends everything later when the assistant was away', async () => {
    await app.prisma.record.createMany({
      data: Array.from({ length: 320 }, (_, index) =>
        record(`t${index}`, index + 1),
      ),
    });
    await app.prisma.computerPresence.create({
      data: {
        name: 'pc',
        lastSeenAt: app.clock.now(),
        bootedAt: app.clock.now(),
      },
    });
    assistant.statuses = [503];
    await expect(forward.execute()).rejects.toThrow('503');
    expect(assistant.items).toEqual([]);

    await forward.execute();
    expect(types().filter((type) => type === 'task.created')).toHaveLength(320);
    expect(types().filter((type) => type === 'computer.on')).toHaveLength(1);
    expect(await app.prisma.outgoingEvent.count()).toBe(0);
  });

  it('sends each finished minute of the server once', async () => {
    const now = app.clock.now().getTime();
    const current = now - (now % 60_000);
    const data = {
      hostname: 'server',
      uptimeSeconds: 1,
      cpuPercent: 5,
      load: 1,
      memory: { usedBytes: 1, totalBytes: 2 },
      disk: { usedBytes: 1, totalBytes: 2 },
      network: { receivedPerSecond: 1, sentPerSecond: 1 },
      temperatureCelsius: 40,
      battery: null,
      lastBackupAt: null,
      applications: [],
    };
    await app.prisma.serverMeasurement.createMany({
      data: Array.from({ length: 46 }, (_, index) => ({
        minute: new Date(current - index * 60_000),
        measuredAt: new Date(current - index * 60_000),
        data,
      })),
    });
    await forward.execute();
    await forward.execute();
    const moments = assistant.items
      .filter(({ name }) => name === 'cpu.used')
      .map(({ at }) => at);
    expect(new Set(moments).size).toBe(45);
    expect(moments).toHaveLength(45);
    expect(moments).not.toContain(new Date(current).toISOString());
  });

  it('introduces itself again and renews its token when asked', async () => {
    await app.prisma.record.create({ data: record('t1', 1) });
    await forward.execute();
    const { registrations, tokens } = assistant;
    assistant.forget();
    assistant.statuses = [401];
    await app.prisma.record.create({ data: record('t2', 2) });
    await forward.execute();
    expect(assistant.registrations).toBe(registrations + 1);
    expect(assistant.tokens).toBe(tokens + 1);
    expect(types()).toEqual(['task.created']);
  });

  it('starts over when the database went back in time', async () => {
    await app.prisma.record.create({ data: record('t1', 9) });
    await forward.execute();
    await app.prisma.record.deleteMany();
    await app.prisma.record.create({ data: record('t2', 1) });
    await forward.execute();
    expect(assistant.items.map(({ id }) => id?.split(':')[1])).toEqual([
      't1',
      't2',
    ]);
  });

  it('does not let its own client into the app', async () => {
    const token = await app.token({
      clientId: 'life-hub-events',
      realm: url,
    });
    await app
      .call('post', '/sync', token)
      .send({ cursor: 0, changes: [] })
      .expect(403);
  });
});
