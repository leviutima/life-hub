import type { z } from 'zod';
import {
  errorOf,
  send,
  sendForBytes,
  type Fetch,
  type HttpAnswer,
} from './http';

export interface TokenSource {
  accessToken(): Promise<string>;
  discard(token: string): void;
}

export interface AssistantOptions {
  url: string;
  fetch: Fetch;
  fetchBytes: Fetch;
  tokens: TokenSource;
}

type Method = 'GET' | 'POST' | 'DELETE';

type Attempt<T extends HttpAnswer> = (token: string) => Promise<T>;

const PATIENCE_MS = 45_000;

export class Assistant {
  private readonly url: string;

  constructor(private readonly options: AssistantOptions) {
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

  async upload<T>(
    path: string,
    content: Uint8Array,
    type: string,
    schema: z.ZodType<T>,
  ): Promise<T> {
    const answer = await this.authorized((token) =>
      send(
        this.options.fetchBytes,
        `${this.url}${path}`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': type },
          body: content as BodyInit,
        },
        PATIENCE_MS,
      ),
    );
    return schema.parse(answer.body);
  }

  async download(path: string, body: unknown): Promise<Uint8Array> {
    const answer = await this.authorized((token) =>
      sendForBytes(
        this.options.fetchBytes,
        `${this.url}${path}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
        PATIENCE_MS,
      ),
    );
    return answer.bytes;
  }

  private request(
    method: Method,
    path: string,
    body?: unknown,
  ): Promise<HttpAnswer> {
    return this.authorized((token) => this.attempt(method, path, token, body));
  }

  private async authorized<T extends HttpAnswer>(
    attempt: Attempt<T>,
  ): Promise<T> {
    const { tokens } = this.options;
    const token = await tokens.accessToken();
    let answer = await attempt(token);
    if (answer.status === 401) {
      tokens.discard(token);
      answer = await attempt(await tokens.accessToken());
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
    return send(
      this.options.fetch,
      `${this.url}${path}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body !== undefined && { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      },
      PATIENCE_MS,
    );
  }
}
