import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnreachableError } from '../api/http';
import { SessionEndedError, type Tokens } from './gatehouse';
import { SessionStore } from './session-store';

const accessToken = (name: string, ...roles: string[]) =>
  `h.${btoa(JSON.stringify({ sub: 'id-of-ana', name, realm_access: { roles } }))}.s`;

const tokens = (name: string, ...roles: string[]): Tokens => ({
  accessToken: accessToken(name, ...roles),
  refreshToken: `refresh-${name}`,
  expiresInSeconds: 300,
});

describe('SessionStore', () => {
  let saved: string | null;
  let now: number;
  const refresh = vi.fn<(token: string) => Promise<Tokens>>();
  const revoke = vi.fn<(token: string) => Promise<void>>();
  const create = () =>
    new SessionStore(
      { refresh, revoke },
      {
        load: () => Promise.resolve(saved),
        save: (value) => {
          saved = value;
          return Promise.resolve();
        },
        clear: () => {
          saved = null;
          return Promise.resolve();
        },
      },
      'admin-hub',
      () => now,
    );

  beforeEach(() => {
    saved = null;
    now = 0;
    refresh.mockReset();
    revoke.mockReset().mockResolvedValue();
  });

  it('starts signed out when nothing was saved or it cannot be read', async () => {
    for (const value of [null, 'not json', '{}']) {
      saved = value;
      const store = create();
      expect(store.snapshot().status).toBe('loading');
      await store.restore();
      expect(store.snapshot().status).toBe('signed-out');
    }
  });

  it('comes back signed in, never saving the access token', async () => {
    await create().open('ana', tokens('one', 'admin-hub'));
    expect(saved).not.toContain(accessToken('one', 'admin-hub'));

    const store = create();
    await store.restore();
    expect(store.snapshot()).toEqual({
      status: 'signed-in',
      subject: 'id-of-ana',
      username: 'ana',
      canControlPower: true,
      ended: false,
    });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes once for many requests and keeps the new refresh token', async () => {
    const store = create();
    await store.open('ana', tokens('one'));
    await expect(store.accessToken()).resolves.toBe(accessToken('one'));

    now = 271_000;
    refresh.mockResolvedValue(tokens('two', 'admin-hub'));
    const answers = await Promise.all([
      store.accessToken(),
      store.accessToken(),
    ]);

    expect(answers).toEqual(Array(2).fill(accessToken('two', 'admin-hub')));
    expect(refresh).toHaveBeenCalledExactlyOnceWith('refresh-one');
    expect(saved).toContain('refresh-two');
    expect(store.snapshot().canControlPower).toBe(true);
  });

  it('stays signed in while the server is out of reach', async () => {
    const store = create();
    await store.open('ana', tokens('one'));
    store.discard(accessToken('one'));
    refresh.mockRejectedValueOnce(new UnreachableError());

    await expect(store.accessToken()).rejects.toBeInstanceOf(UnreachableError);
    expect(store.snapshot().status).toBe('signed-in');

    refresh.mockResolvedValueOnce(tokens('two'));
    await expect(store.accessToken()).resolves.toBe(accessToken('two'));
  });

  it('signs out when the session ended, remembering who it was', async () => {
    const store = create();
    await store.open('ana', tokens('one'));
    store.discard(accessToken('one'));
    refresh.mockRejectedValue(new SessionEndedError());

    await expect(store.accessToken()).rejects.toBeInstanceOf(SessionEndedError);
    expect(store.snapshot()).toMatchObject({
      status: 'signed-out',
      subject: null,
      username: 'ana',
      ended: true,
    });
    expect(saved).toBeNull();
  });

  it('does not come back to life when a refresh ends after signing out', async () => {
    const store = create();
    await store.open('ana', tokens('one'));
    store.discard(accessToken('one'));
    let answer = (_: Tokens) => {};
    refresh.mockReturnValue(new Promise((resolve) => (answer = resolve)));

    const pending = store.accessToken();
    const refused = expect(pending).rejects.toBeInstanceOf(SessionEndedError);
    await store.signOut();
    answer(tokens('two'));
    await refused;

    expect(store.snapshot().status).toBe('signed-out');
    expect(saved).toBeNull();
    expect(revoke.mock.calls).toEqual([['refresh-one'], ['refresh-two']]);
  });

  it('signs out even without reaching the server', async () => {
    const store = create();
    await store.open('ana', tokens('one'));
    revoke.mockRejectedValue(new UnreachableError());
    await store.signOut();
    expect(store.snapshot().status).toBe('signed-out');
  });
});
