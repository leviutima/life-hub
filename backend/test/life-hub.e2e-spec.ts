import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { exportJWK, generateKeyPair, createLocalJWKSet, SignJWT } from 'jose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Clock } from '../src/shared/application/time/clock.js';
import { GatehouseKeys } from '../src/shared/infrastructure/auth/gatehouse-keys.js';
import type { Env } from '../src/shared/infrastructure/config/env.schema.js';
import { PrismaService } from '../src/shared/infrastructure/prisma/prisma.service.js';
import { ManualClock } from '../src/shared/testing/test-clock.js';

type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
type Method = 'get' | 'post' | 'delete';

const measurement = {
  hostname: 'servidor',
  uptimeSeconds: 7200,
  cpuPercent: 12.5,
  load: 0.4,
  memory: { usedBytes: 1_000, totalBytes: 4_000 },
  disk: { usedBytes: 10, totalBytes: 100 },
  network: { receivedPerSecond: 5, sentPerSecond: 6 },
  temperatureCelsius: 58,
  battery: { percent: 100, charging: true },
  lastBackupAt: '2026-12-26T18:00:00.000Z',
  applications: [
    {
      name: 'Gatehouse',
      version: 'af5930b',
      services: [{ name: 'backend', state: 'running', memoryBytes: 2_000 }],
    },
  ],
};

describe('Life Hub (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let clock: ManualClock;
  let keys: Keys;
  let issuer: string;
  let owner: string;
  let guest: string;
  let pc: string;
  let server: string;

  interface TokenOptions {
    clientId?: string;
    roles?: string[];
    claims?: Record<string, unknown>;
    signer?: Keys;
    typ?: string;
    expiresIn?: string;
    realm?: string;
  }

  const token = ({
    clientId = 'life-hub-app',
    roles = [],
    claims = {},
    signer = keys,
    typ = 'at+jwt',
    expiresIn = '5m',
    realm = issuer,
  }: TokenOptions = {}) =>
    new SignJWT({ client_id: clientId, realm_access: { roles }, ...claims })
      .setProtectedHeader({ alg: 'ES256', typ, kid: 'test' })
      .setIssuer(realm)
      .setAudience(realm)
      .setSubject('user-1')
      .setExpirationTime(expiresIn)
      .sign(signer.privateKey);

  const call = (method: Method, path: string, bearer: string) =>
    request(app.getHttpServer())[method](path).auth(bearer, { type: 'bearer' });
  const heartbeat = (runningCommandId?: string) =>
    call('post', '/agents/pc/heartbeat', pc).send({
      name: 'PC',
      uptimeSeconds: 60,
      runningCommandId,
    });
  const ask = (action: string, bearer = owner) =>
    call('post', '/computer/commands', bearer).send({ action });
  const nextWake = () => call('post', '/agents/server/commands/next', server);

  beforeAll(async () => {
    keys = await generateKeyPair('ES256');
    clock = new ManualClock(new Date());
    const jwk = await exportJWK(keys.publicKey);
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(GatehouseKeys)
      .useValue({
        resolve: createLocalJWKSet({
          keys: [{ ...jwk, alg: 'ES256', kid: 'test' }],
        }),
      })
      .overrideProvider(Clock)
      .useValue(clock)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    issuer = app
      .get<ConfigService<Env, true>>(ConfigService)
      .get('LIFEHUB_ISSUER', { infer: true });
    owner = await token({ roles: ['admin-hub'] });
    guest = await token();
    pc = await token({ clientId: 'life-hub-pc' });
    server = await token({ clientId: 'life-hub-server' });
  });

  beforeEach(async () => {
    await prisma.powerCommand.deleteMany();
    await prisma.computerPresence.deleteMany();
    await prisma.serverMeasurement.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers the health checks without a token', async () => {
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });

  describe('access', () => {
    it.each<[string, () => Promise<string>]>([
      [
        'signed by someone else',
        async () => token({ signer: await generateKeyPair('ES256') }),
      ],
      ['expired', () => token({ expiresIn: '-1m' })],
      ['that is an ID token', () => token({ typ: 'JWT' })],
      [
        'of another realm',
        () => token({ realm: 'https://other/realms/master' }),
      ],
      ['bound to a DPoP key', () => token({ claims: { cnf: { jkt: 'k' } } })],
    ])('refuses a token %s', async (_name, make) => {
      await call('get', '/computer', await make()).expect(401);
    });

    it('refuses a request without a token', async () => {
      await request(app.getHttpServer()).get('/computer').expect(401);
      await request(app.getHttpServer()).get('/server').expect(401);
    });

    it('lets anyone signed in to the app look, but only the power role act', async () => {
      await call('get', '/computer', guest).expect(200);
      await call('get', '/server', guest).expect(200);
      await ask('WAKE', guest).expect(403);
      await ask('WAKE').expect(201);
    });

    it('keeps each agent and other clients in their own endpoints', async () => {
      const other = await token({ clientId: 'web', roles: ['admin-hub'] });
      await call('get', '/computer', other).expect(403);
      await ask('SHUTDOWN', pc).expect(403);
      await call('get', '/computer', server).expect(403);
      await call('post', '/agents/pc/heartbeat', server).expect(403);
      await call('post', '/agents/pc/heartbeat', owner).expect(403);
      await call('post', '/agents/server/commands/next', pc).expect(403);
    });
  });

  describe('computer', () => {
    it('is on while its agent answers and off soon after it stops', async () => {
      await heartbeat().expect(200);
      const on = await call('get', '/computer', guest);
      expect(on.body).toMatchObject({ online: true, name: 'PC' });

      clock.advance(16);
      const off = await call('get', '/computer', guest);
      expect(off.body).toMatchObject({ online: false, name: 'PC' });
    });

    it('delivers a shutdown to the computer once and records the result', async () => {
      await heartbeat();
      const { body } = await ask('SHUTDOWN').expect(201);
      const { id } = body as { id: string };
      expect((await nextWake()).body).toEqual({
        command: null,
        canceled: false,
      });

      expect((await heartbeat()).body).toEqual({
        command: { id, action: 'SHUTDOWN' },
        canceled: false,
      });
      expect((await heartbeat()).body).toMatchObject({ command: null });

      await call('post', `/agents/pc/commands/${id}/result`, pc)
        .send({ succeeded: true })
        .expect(204);
      const state = await call('get', '/computer', guest);
      expect(state.body).toMatchObject({
        activeCommand: null,
        recentCommands: [{ id, status: 'DONE' }],
      });
    });

    it('gives a command to only one of two polls at the same time', async () => {
      await heartbeat();
      await ask('RESTART').expect(201);

      const answers = await Promise.all(
        Array.from({ length: 5 }, () => heartbeat()),
      );

      const delivered = answers.filter(
        ({ body }) => (body as { command: unknown }).command !== null,
      );
      expect(delivered).toHaveLength(1);
    });

    it('never delivers a command that expired', async () => {
      await heartbeat();
      await ask('SHUTDOWN').expect(201);
      clock.advance(61);

      expect((await heartbeat()).body).toMatchObject({ command: null });
      const state = await call('get', '/computer', guest);
      expect(state.body).toMatchObject({
        activeCommand: null,
        recentCommands: [{ status: 'EXPIRED' }],
      });
    });

    it('tells the computer to stop when the command is canceled in the countdown', async () => {
      await heartbeat();
      const { body } = await ask('SHUTDOWN');
      const { id } = body as { id: string };
      await heartbeat();
      expect((await heartbeat(id)).body).toMatchObject({ canceled: false });

      await call('delete', `/computer/commands/${id}`, guest).expect(403);
      await call('delete', `/computer/commands/${id}`, owner).expect(204);

      expect((await heartbeat(id)).body).toMatchObject({ canceled: true });
      await call('delete', `/computer/commands/${id}`, owner).expect(404);
    });

    it('accepts one command at a time, even when asked twice at once', async () => {
      await heartbeat();

      const answers = await Promise.all([ask('SHUTDOWN'), ask('RESTART')]);

      expect(answers.map(({ status }) => status).sort((a, b) => a - b)).toEqual(
        [201, 409],
      );
    });

    it('sends the wake command to the server and only when the computer is off', async () => {
      await ask('SHUTDOWN')
        .expect(409)
        .expect(({ body }) =>
          expect(body).toMatchObject({ error: 'computer_offline' }),
        );
      const { body } = await ask('WAKE').expect(201);
      expect((await nextWake()).body).toEqual({
        command: { id: (body as { id: string }).id, action: 'WAKE' },
        canceled: false,
      });

      await heartbeat();
      await ask('WAKE')
        .expect(409)
        .expect(({ body: refused }) =>
          expect(refused).toMatchObject({ error: 'computer_already_on' }),
        );
    });

    it('refuses an unknown action and an id that is not one', async () => {
      await ask('EXPLODE').expect(400);
      await call('delete', '/computer/commands/nope', owner).expect(400);
    });
  });

  describe('server', () => {
    const measure = (change = {}) =>
      call('post', '/agents/server/measurements', server).send({
        ...measurement,
        ...change,
      });

    it('shows the last measurement and says when it is old', async () => {
      const empty = await call('get', '/server', guest);
      expect(empty.body).toEqual({
        fresh: false,
        measuredAt: null,
        measurement: null,
      });

      await measure().expect(204);
      const fresh = await call('get', '/server', guest);
      expect(fresh.body).toMatchObject({ fresh: true, measurement });

      clock.advance(31);
      const old = await call('get', '/server', guest);
      expect(old.body).toMatchObject({ fresh: false, measurement });
    });

    it('keeps one point per minute and forgets what is older than a day', async () => {
      await measure({ cpuPercent: 99 }).expect(204);
      clock.advance(25 * 3600);
      await measure({ cpuPercent: 10 }).expect(204);
      clock.advance(60);
      await measure({ cpuPercent: 20 }).expect(204);
      await measure({ cpuPercent: 30 }).expect(204);

      const { body } = await call('get', '/server/history?hours=24', guest);

      expect(body).toMatchObject([
        { cpuPercent: 10, memoryPercent: 25 },
        { cpuPercent: 30, temperatureCelsius: 58 },
      ]);
      await call('get', '/server/history?hours=48', guest).expect(400);
    });

    it('refuses a measurement that does not make sense', async () => {
      await measure({ cpuPercent: 400 }).expect(400);
    });
  });
});
