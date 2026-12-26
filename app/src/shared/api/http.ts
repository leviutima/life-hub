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

export const REQUEST_TIMEOUT_MS = 10_000;

export async function send(
  fetchFn: Fetch,
  url: string,
  init: RequestInit,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<HttpAnswer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchFn(url, { ...init, signal: controller.signal });
    return { status: response.status, body: parseJson(await response.text()) };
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

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
