import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError } from './http';
import { LifeHub } from './life-hub';

function lifeHub(...answers: [number, unknown][]) {
  const fetch = vi.fn((_url: string, _init: RequestInit) => {
    const [status, body] = answers.shift()!;
    return Promise.resolve(
      new Response(status === 204 ? null : JSON.stringify(body), { status }),
    );
  });
  const accessToken = vi
    .fn<() => Promise<string>>()
    .mockResolvedValueOnce('old')
    .mockResolvedValue('new');
  const discard = vi.fn();
  return {
    subject: new LifeHub({
      url: 'https://hub.example/',
      fetch,
      tokens: { accessToken, discard },
    }),
    fetch,
    discard,
  };
}

const authorizationOf = (init: RequestInit) =>
  (init.headers as Record<string, string>)['Authorization'];

describe('LifeHub', () => {
  it('sends the token and checks the answer', async () => {
    const { subject, fetch } = lifeHub([200, { on: true }], [200, { on: 1 }]);
    const schema = z.object({ on: z.boolean() });

    await expect(subject.get('/computer', schema)).resolves.toEqual({
      on: true,
    });
    expect(fetch.mock.calls[0]![0]).toBe('https://hub.example/computer');
    expect(authorizationOf(fetch.mock.calls[0]![1])).toBe('Bearer old');
    await expect(subject.get('/computer', schema)).rejects.toThrow();
  });

  it('tries once more with a new token', async () => {
    const { subject, fetch, discard } = lifeHub([401, null], [204, null]);
    await subject.delete('/computer/commands/1');
    expect(discard).toHaveBeenCalledWith('old');
    expect(authorizationOf(fetch.mock.calls[1]![1])).toBe('Bearer new');
  });

  it('sends a file with the same care for the token', async () => {
    const { subject, discard } = lifeHub();
    const attempt = vi
      .fn()
      .mockResolvedValueOnce({ status: 401, body: null })
      .mockResolvedValueOnce({ status: 204, body: null });
    await subject.transfer('/books/1/file', attempt);
    expect(discard).toHaveBeenCalledWith('old');
    expect(attempt).toHaveBeenLastCalledWith(
      'https://hub.example/books/1/file',
      { Authorization: 'Bearer new' },
    );
  });

  it('gives up after the second refusal and keeps the reason of an error', async () => {
    const refused = lifeHub([401, null], [401, null]);
    await expect(refused.subject.delete('/x')).rejects.toMatchObject({
      status: 401,
    });
    expect(refused.fetch).toHaveBeenCalledTimes(2);

    const conflict = lifeHub([409, { error: 'computer_offline' }]);
    await expect(conflict.subject.delete('/x')).rejects.toEqual(
      new ApiError(409, 'computer_offline'),
    );
  });
});
