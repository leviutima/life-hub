import type { z } from 'zod';
import { errorOf, send, type Fetch, type HttpAnswer } from './http';

export interface TokenSource {
  accessToken(): Promise<string>;
  discard(token: string): void;
}

export interface LifeHubOptions {
  url: string;
  fetch: Fetch;
  tokens: TokenSource;
}

type Method = 'GET' | 'POST' | 'DELETE';

export class LifeHub {
  private readonly url: string;

  constructor(private readonly options: LifeHubOptions) {
    this.url = options.url.replace(/\/+$/, '');
  }

  async get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    return schema.parse((await this.request('GET', path)).body);
  }

  async post<T>(path: string, body: unknown, schema: z.ZodType<T>): Promise<T> {
    return schema.parse((await this.request('POST', path, body)).body);
  }

  async delete(path: string): Promise<void> {
    await this.request('DELETE', path);
  }

  private async request(
    method: Method,
    path: string,
    body?: unknown,
  ): Promise<HttpAnswer> {
    const { tokens } = this.options;
    const token = await tokens.accessToken();
    let answer = await this.attempt(method, path, token, body);
    if (answer.status === 401) {
      tokens.discard(token);
      answer = await this.attempt(
        method,
        path,
        await tokens.accessToken(),
        body,
      );
    }
    if (answer.status < 200 || answer.status > 299) {
      throw errorOf(answer);
    }
    return answer;
  }

  private attempt(
    method: Method,
    path: string,
    token: string,
    body: unknown,
  ): Promise<HttpAnswer> {
    return send(this.options.fetch, `${this.url}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
}
