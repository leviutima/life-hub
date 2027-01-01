export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export interface HttpAnswer {
  status: number;
  body: unknown;
}

export class UnreachableError extends Error {
  constructor() {
    super('The server did not answer');
    this.name = 'UnreachableError';
  }
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
    this.name = 'ApiError';
  }
}

export interface BinaryAnswer extends HttpAnswer {
  bytes: Uint8Array;
}

export const REQUEST_TIMEOUT_MS = 10_000;

export async function send(
  fetchFn: Fetch,
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<HttpAnswer> {
  return exchange(fetchFn, url, init, timeoutMs, async (response) => ({
    status: response.status,
    body: parseJson(await response.text()),
  }));
}

export async function sendForBytes(
  fetchFn: Fetch,
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<BinaryAnswer> {
  return exchange(fetchFn, url, init, timeoutMs, async (response) => ({
    status: response.status,
    body: response.ok ? null : parseJson(await response.text()),
    bytes: response.ok
      ? new Uint8Array(await response.arrayBuffer())
      : new Uint8Array(),
  }));
}

async function exchange<T>(
  fetchFn: Fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
  read: (response: Response) => Promise<T>,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await read(
      await fetchFn(url, { ...init, signal: controller.signal }),
    );
  } catch {
    throw new UnreachableError();
  } finally {
    clearTimeout(timer);
  }
}

export function errorOf({ status, body }: HttpAnswer): ApiError {
  const code =
    typeof body === 'object' && body !== null && 'error' in body
      ? String(body.error)
      : 'unknown';
  return new ApiError(status, code);
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
