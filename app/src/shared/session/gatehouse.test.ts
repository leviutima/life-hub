import { describe, expect, it } from 'vitest';
import { ApiError, UnreachableError } from '../api/http';
import { Gatehouse, SessionEndedError } from './gatehouse';

const granted = { access_token: 'a', refresh_token: 'r', expires_in: 300 };

function gatehouse(...answers: [number, unknown][]) {
  const sent: { url: string; form: Record<string, string> }[] = [];
  const subject = new Gatehouse({
    issuer: 'https://id.example/realms/life-hub/',
    clientId: 'life-hub-app',
    redirectUri: 'lifehub://callback',
    createVerifier: () => 'verifier',
    challengeOf: (verifier) => Promise.resolve(`hash-of-${verifier}`),
    fetch: (url, init) => {
      sent.push({
        url,
        form: Object.fromEntries(new URLSearchParams(init.body as string)),
      });
      const [status, body] = answers.shift()!;
      return Promise.resolve(new Response(JSON.stringify(body), { status }));
    },
  });
  return { subject, sent };
}

describe('Gatehouse', () => {
  it('signs in and exchanges the code with the same verifier', async () => {
    const { subject, sent } = gatehouse(
      [200, { authorization_code: 'code' }],
      [200, granted],
    );

    await expect(subject.signIn('ana', 'p&ss=ç 1')).resolves.toEqual({
      kind: 'signed-in',
      tokens: { accessToken: 'a', refreshToken: 'r', expiresInSeconds: 300 },
    });
    expect(sent).toEqual([
      {
        url: 'https://id.example/realms/life-hub/protocol/openid-connect/auth/challenge',
        form: {
          client_id: 'life-hub-app',
          redirect_uri: 'lifehub://callback',
          scope: 'openid',
          code_challenge: 'hash-of-verifier',
          code_challenge_method: 'S256',
          username: 'ana',
          password: 'p&ss=ç 1',
        },
      },
      {
        url: 'https://id.example/realms/life-hub/protocol/openid-connect/token',
        form: {
          client_id: 'life-hub-app',
          grant_type: 'authorization_code',
          code: 'code',
          redirect_uri: 'lifehub://callback',
          code_verifier: 'verifier',
        },
      },
    ]);
  });

  it('asks for the code, says when it is wrong and does not send the password again', async () => {
    const { subject, sent } = gatehouse(
      [403, { error: 'insufficient_authorization', auth_session: 's1' }],
      [403, { error: 'access_denied', auth_session: 's2' }],
    );

    const first = await subject.signIn('ana', 'secret');
    expect(first).toEqual({
      kind: 'code-required',
      pending: { authSession: 's1', verifier: 'verifier' },
      wrongCode: false,
    });
    await expect(
      subject.confirmCode({ authSession: 's1', verifier: 'verifier' }, '1'),
    ).resolves.toMatchObject({
      wrongCode: true,
      pending: { authSession: 's2' },
    });
    expect(sent[1]!.form).toMatchObject({ auth_session: 's1', otp: '1' });
    expect(sent[1]!.form).not.toHaveProperty('password');
  });

  it.each([
    ['access_denied', 'denied'],
    ['invalid_session', 'expired'],
    ['redirect_to_web', 'browser-required'],
  ])('understands %s', async (error, kind) => {
    const { subject } = gatehouse([403, { error }]);
    await expect(subject.signIn('ana', 'x')).resolves.toEqual({ kind });
  });

  it('does not take a broken setup for a wrong password', async () => {
    const { subject } = gatehouse([400, { error: 'unauthorized_client' }]);
    await expect(subject.signIn('ana', 'x')).rejects.toEqual(
      new ApiError(400, 'unauthorized_client'),
    );
  });

  it('tells an ended session from a server that is failing', async () => {
    const ended = gatehouse([400, { error: 'invalid_grant' }]);
    await expect(ended.subject.refresh('r')).rejects.toBeInstanceOf(
      SessionEndedError,
    );
    const failing = gatehouse([502, null]);
    await expect(failing.subject.refresh('r')).rejects.toBeInstanceOf(ApiError);
  });

  it('says when nothing answered', async () => {
    const subject = new Gatehouse({
      issuer: 'https://id.example/realms/life-hub',
      clientId: 'c',
      redirectUri: 'r',
      createVerifier: () => 'v',
      challengeOf: (verifier) => Promise.resolve(verifier),
      fetch: () => Promise.reject(new TypeError('Network request failed')),
    });
    await expect(subject.signIn('ana', 'x')).rejects.toBeInstanceOf(
      UnreachableError,
    );
  });
});
