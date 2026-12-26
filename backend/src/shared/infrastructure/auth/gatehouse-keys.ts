import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, type JWTVerifyGetKey } from 'jose';
import type { Env } from '../config/env.schema.js';

@Injectable()
export class GatehouseKeys {
  readonly resolve: JWTVerifyGetKey;

  constructor(config: ConfigService<Env, true>) {
    const issuer = config.get('LIFEHUB_ISSUER', { infer: true });
    this.resolve = createRemoteJWKSet(
      new URL(`${issuer}/protocol/openid-connect/certs`),
    );
  }
}
