import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { errors, jwtVerify } from 'jose';
import { z } from 'zod';
import type { Principal } from '../../application/auth/principal.js';
import { TokenVerifier } from '../../application/auth/token-verifier.js';
import type { Env } from '../config/env.schema.js';
import { GatehouseKeys } from './gatehouse-keys.js';

const claimsSchema = z.object({
  sub: z.string().min(1),
  client_id: z.string().min(1),
  realm_access: z.object({ roles: z.array(z.string()) }).optional(),
});

const INFRASTRUCTURE_FAILURES = [errors.JWKSTimeout, errors.JWKSInvalid];

@Injectable()
export class GatehouseTokenVerifier extends TokenVerifier {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly keys: GatehouseKeys,
  ) {
    super();
  }

  async verify(token: string): Promise<Principal | null> {
    const issuer = this.config.get('LIFEHUB_ISSUER', { infer: true });
    try {
      const { payload } = await jwtVerify(token, this.keys.resolve, {
        issuer,
        audience: issuer,
        algorithms: ['ES256'],
        typ: 'at+jwt',
        requiredClaims: ['exp'],
      });
      const claims = claimsSchema.safeParse(payload);
      if (!claims.success || payload.cnf !== undefined) {
        return null;
      }
      return {
        subject: claims.data.sub,
        clientId: claims.data.client_id,
        roles: claims.data.realm_access?.roles ?? [],
      };
    } catch (error) {
      const refused =
        error instanceof errors.JOSEError &&
        error.code !== 'ERR_JOSE_GENERIC' &&
        !INFRASTRUCTURE_FAILURES.some((failure) => error instanceof failure);
      if (refused) {
        return null;
      }
      throw error;
    }
  }
}
