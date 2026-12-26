import { z } from 'zod';
import { errorOf, send, type Fetch, type HttpAnswer } from '../api/http';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface PendingSignIn {
  authSession: string;
  verifier: string;
}

export type SignInResult =
  | { kind: 'signed-in'; tokens: Tokens }
  | { kind: 'code-required'; pending: PendingSignIn; wrongCode: boolean }
  | { kind: 'denied' }
  | { kind: 'expired' }
  | { kind: 'browser-required' };

export class SessionEndedError extends Error {
  constructor() {
    super('The session ended');
    this.name = 'SessionEndedError';
  }
}

export interface GatehouseOptions {
  issuer: string;
  clientId: string;
  redirectUri: string;
  fetch: Fetch;
  createVerifier: () => string;
  challengeOf: (verifier: string) => Promise<string>;
}

const tokensSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number(),
});

const authorizedSchema = z.object({ authorization_code: z.string() });

const refusedSchema = z.object({
  error: z.string(),
  auth_session: z.string().optional(),
});

export class Gatehouse {
  private readonly endpoint: string;

  constructor(private readonly options: GatehouseOptions) {
    this.endpoint = `${options.issuer.replace(/\/+$/, '')}/protocol/openid-connect`;
  }

  signIn(username: string, password: string): Promise<SignInResult> {
    return this.challenge(this.options.createVerifier(), {
      username,
      password,
    });
  }

  confirmCode(pending: PendingSignIn, code: string): Promise<SignInResult> {
    return this.challenge(pending.verifier, {
      auth_session: pending.authSession,
      otp: code,
    });
  }

  async refresh(refreshToken: string): Promise<Tokens> {
    const answer = await this.post('token', {
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
    if (answer.status !== 200) {
      const error = errorOf(answer);
      throw error.code === 'invalid_grant' ? new SessionEndedError() : error;
    }
    return toTokens(answer.body);
  }

  async revoke(refreshToken: string): Promise<void> {
    await this.post('revoke', {
      token: refreshToken,
      token_type_hint: 'refresh_token',
    });
  }

  private async challenge(
    verifier: string,
    step: Record<string, string>,
  ): Promise<SignInResult> {
    const answer = await this.post('auth/challenge', {
      redirect_uri: this.options.redirectUri,
      scope: 'openid',
      code_challenge: await this.options.challengeOf(verifier),
      code_challenge_method: 'S256',
      ...step,
    });
    if (answer.status === 200) {
      const { authorization_code } = authorizedSchema.parse(answer.body);
      return {
        kind: 'signed-in',
        tokens: await this.exchange(authorization_code, verifier),
      };
    }
    const refused = refusedSchema.safeParse(answer.body);
    if (answer.status !== 403 || !refused.success) {
      throw errorOf(answer);
    }
    const { error, auth_session: authSession } = refused.data;
    switch (error) {
      case 'insufficient_authorization':
      case 'access_denied':
        return authSession === undefined
          ? { kind: 'denied' }
          : {
              kind: 'code-required',
              pending: { authSession, verifier },
              wrongCode: error === 'access_denied',
            };
      case 'invalid_session':
        return { kind: 'expired' };
      case 'redirect_to_web':
        return { kind: 'browser-required' };
      default:
        throw errorOf(answer);
    }
  }

  private async exchange(code: string, verifier: string): Promise<Tokens> {
    const answer = await this.post('token', {
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.options.redirectUri,
      code_verifier: verifier,
    });
    if (answer.status !== 200) {
      throw errorOf(answer);
    }
    return toTokens(answer.body);
  }

  private post(
    path: string,
    fields: Record<string, string>,
  ): Promise<HttpAnswer> {
    const form = Object.entries({ client_id: this.options.clientId, ...fields })
      .map((pair) => pair.map(encodeURIComponent).join('='))
      .join('&');
    return send(this.options.fetch, `${this.endpoint}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
  }
}

function toTokens(body: unknown): Tokens {
  const { access_token, refresh_token, expires_in } = tokensSchema.parse(body);
  return {
    accessToken: access_token,
    refreshToken: refresh_token,
    expiresInSeconds: expires_in,
  };
}
