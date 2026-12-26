import type { ConfigService } from '@nestjs/config';
import { errors, generateKeyPair, SignJWT } from 'jose';
import type { Env } from '../config/env.schema.js';
import type { GatehouseKeys } from './gatehouse-keys.js';
import { GatehouseTokenVerifier } from './gatehouse-token-verifier.js';

const issuer = 'https://gatehouse.example/realms/life-hub';

async function tokenAndVerifier(failure: Error) {
  const { privateKey } = await generateKeyPair('ES256');
  const token = await new SignJWT({ client_id: 'app' })
    .setProtectedHeader({ alg: 'ES256', typ: 'at+jwt', kid: 'key' })
    .setIssuer(issuer)
    .setAudience(issuer)
    .setSubject('user')
    .setExpirationTime('5m')
    .sign(privateKey);
  const verifier = new GatehouseTokenVerifier(
    { get: () => issuer } as unknown as ConfigService<Env, true>,
    { resolve: () => Promise.reject(failure) } as GatehouseKeys,
  );
  return { token, verifier };
}

describe('GatehouseTokenVerifier', () => {
  it.each([
    ['cannot be reached', new TypeError('fetch failed')],
    ['takes too long', new errors.JWKSTimeout()],
    ['answers with an error', new errors.JOSEError('Expected 200 OK')],
  ])(
    'does not call the token invalid when Gatehouse %s',
    async (_name, failure) => {
      const { token, verifier } = await tokenAndVerifier(failure);

      await expect(verifier.verify(token)).rejects.toBe(failure);
    },
  );

  it('refuses a token signed with a key the realm does not have', async () => {
    const { token, verifier } = await tokenAndVerifier(
      new errors.JWKSNoMatchingKey(),
    );

    await expect(verifier.verify(token)).resolves.toBeNull();
  });

  it('refuses something that is not a token', async () => {
    const { verifier } = await tokenAndVerifier(new Error('unused'));

    await expect(verifier.verify('nope')).resolves.toBeNull();
  });
});
