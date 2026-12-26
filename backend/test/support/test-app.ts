import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { Clock } from '../../src/shared/application/time/clock.js';
import { GatehouseKeys } from '../../src/shared/infrastructure/auth/gatehouse-keys.js';
import type { Env } from '../../src/shared/infrastructure/config/env.schema.js';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service.js';
import { ManualClock } from '../../src/shared/testing/test-clock.js';

export type Keys = Awaited<ReturnType<typeof generateKeyPair>>;
export type Method = 'get' | 'post' | 'delete';

export interface TokenOptions {
  subject?: string;
  clientId?: string;
  roles?: string[];
  claims?: Record<string, unknown>;
  signer?: Keys;
  typ?: string;
  expiresIn?: string;
  realm?: string;
}

export class TestApp {
  private constructor(
    readonly app: INestApplication<App>,
    readonly prisma: PrismaService,
    readonly clock: ManualClock,
    private readonly keys: Keys,
    private readonly issuer: string,
  ) {}

  static async start(): Promise<TestApp> {
    const keys = await generateKeyPair('ES256');
    const clock = new ManualClock(new Date());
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
    const app: INestApplication<App> = moduleRef.createNestApplication();
    await app.init();
    const issuer = app
      .get<ConfigService<Env, true>>(ConfigService)
      .get('LIFEHUB_ISSUER', { infer: true });
    return new TestApp(app, app.get(PrismaService), clock, keys, issuer);
  }

  token({
    subject = 'user-1',
    clientId = 'life-hub-app',
    roles = [],
    claims = {},
    signer = this.keys,
    typ = 'at+jwt',
    expiresIn = '5m',
    realm = this.issuer,
  }: TokenOptions = {}): Promise<string> {
    return new SignJWT({
      client_id: clientId,
      realm_access: { roles },
      ...claims,
    })
      .setProtectedHeader({ alg: 'ES256', typ, kid: 'test' })
      .setIssuer(realm)
      .setAudience(realm)
      .setSubject(subject)
      .setExpirationTime(expiresIn)
      .sign(signer.privateKey);
  }

  request() {
    return request(this.app.getHttpServer());
  }

  call(method: Method, path: string, bearer: string) {
    return this.request()[method](path).auth(bearer, { type: 'bearer' });
  }

  close(): Promise<void> {
    return this.app.close();
  }
}
