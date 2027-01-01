import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError } from './http';
import { Assistant } from './assistant';

function assistant(...answers: [number, unknown][]) {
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
    subject: new Assistant({
      url: 'https://assistant.example/',
      fetch,
      fetchBytes: fetch,
      tokens: { accessToken, discard },
    }),
    fetch,
    discard,
  };
}

const authorizationOf = (init: RequestInit) =>
  (init.headers as Record<string, string>)['Authorization'];

describe('Assistant', () => {
  it('sends the token and checks the answer', async () => {
    const { subject, fetch } = assistant([200, { on: true }], [200, { on: 1 }]);
    const schema = z.object({ on: z.boolean() });

    await expect(subject.get('/computer', schema)).resolves.toEqual({
      on: true,
    });
    expect(fetch.mock.calls[0]![0]).toBe('https://assistant.example/computer');
    expect(authorizationOf(fetch.mock.calls[0]![1])).toBe('Bearer old');
    await expect(subject.get('/computer', schema)).rejects.toThrow();
  });

  it('tries once more with a new token', async () => {
    const { subject, fetch, discard } = assistant([401, null], [204, null]);
    await subject.delete('/computer/commands/1');
    expect(discard).toHaveBeenCalledWith('old');
    expect(authorizationOf(fetch.mock.calls[1]![1])).toBe('Bearer new');
  });

  it('gives up after the second refusal and keeps the reason of an error', async () => {
    const refused = assistant([401, null], [401, null]);
    await expect(refused.subject.delete('/x')).rejects.toMatchObject({
      status: 401,
    });
    expect(refused.fetch).toHaveBeenCalledTimes(2);

    const conflict = assistant([409, { error: 'computer_offline' }]);
    await expect(conflict.subject.delete('/x')).rejects.toEqual(
      new ApiError(409, 'computer_offline'),
    );
  });

  it('sends a recording and brings a speech', async () => {
    const { subject, fetch } = assistant([200, { text: 'oi' }], [200, [1, 2]]);
    const audio = new Uint8Array([1, 2, 3]);
    await expect(
      subject.upload(
        '/voice/hear',
        audio,
        'audio/mp4',
        z.object({ text: z.string() }),
      ),
    ).resolves.toEqual({ text: 'oi' });
    expect(fetch.mock.calls[0]![1]).toMatchObject({
      body: audio,
      headers: { 'Content-Type': 'audio/mp4' },
    });
    const speech = await subject.download('/voice/speak', { text: 'oi' });
    expect(new TextDecoder().decode(speech)).toBe('[1,2]');
  });

  it('keeps the reason when the voice is off', async () => {
    const { subject } = assistant([503, { error: 'voice_off' }]);
    await expect(subject.download('/voice/speak', {})).rejects.toEqual(
      new ApiError(503, 'voice_off'),
    );
  });
});
