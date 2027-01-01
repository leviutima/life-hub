import { describe, expect, it, vi } from 'vitest';
import {
  TalkStore,
  type Permission,
  type TalkDevice,
  type TalkServer,
} from './talk-store';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

function talk(
  server: Partial<TalkServer> = {},
  permission: Permission = 'granted',
) {
  let hear: (decibels: number, at: number) => void = () => undefined;
  const playing = deferred<void>();
  const device = {
    allow: vi.fn<TalkDevice['allow']>(async () => permission),
    record: vi.fn<TalkDevice['record']>(async (onLevel) => {
      hear = onLevel;
    }),
    finish: vi.fn<TalkDevice['finish']>(async () => new Uint8Array([1])),
    discard: vi.fn(async () => undefined),
    play: vi.fn<TalkDevice['play']>(() => playing.promise),
    silence: vi.fn(() => playing.resolve()),
  };
  const say = vi.fn();
  const store = new TalkStore(
    device,
    {
      hear: async () => 'como está o servidor',
      speak: async () => new Uint8Array(),
      ...server,
    },
    say,
    (error) => (error === 'nothing' ? 'nothing' : 'offline'),
  );
  return {
    store,
    device,
    say,
    playing,
    speakFor: (ms: number, db: number, from = 0) => {
      for (let at = from + 100; at <= from + ms; at += 100) {
        hear(db, at);
      }
    },
  };
}

describe('TalkStore', () => {
  it('sends what it heard when the person stops speaking', async () => {
    const { store, say, speakFor } = talk();
    await store.tap();
    expect(store.snapshot().step).toBe('listening');
    speakFor(300, -55);
    speakFor(1000, -10, 300);
    expect(store.levelSnapshot()).toBeGreaterThan(0.7);
    speakFor(1500, -55, 1300);
    expect(store.snapshot().step).toBe('understanding');
    await flush();
    expect(say).toHaveBeenCalledExactlyOnceWith('como está o servidor');
    expect(store.snapshot()).toEqual({ step: 'idle', problem: null });
  });

  it('says it is recording only when the microphone is open', async () => {
    const { store, device } = talk();
    const open = deferred<void>();
    device.record.mockReturnValue(open.promise);
    const tapping = store.tap();
    await flush();
    expect(store.snapshot().step).toBe('opening');
    open.resolve();
    await tapping;
    expect(store.snapshot().step).toBe('listening');
  });

  it('warns before sending and goes on when the person speaks again', async () => {
    const { store, device, speakFor } = talk();
    await store.tap();
    speakFor(300, -55);
    speakFor(1000, -10, 300);
    speakFor(800, -55, 1300);
    expect(store.snapshot().step).toBe('pausing');
    expect(device.finish).not.toHaveBeenCalled();
    speakFor(500, -10, 2100);
    expect(store.snapshot().step).toBe('listening');
    speakFor(800, -55, 2600);
    await store.tap();
    expect(device.finish).toHaveBeenCalledOnce();
  });

  it('gives up while the microphone opens without harming the next try', async () => {
    const { store, device, say } = talk();
    const first = deferred<void>();
    device.record.mockReturnValueOnce(first.promise);
    const opening = store.tap();
    await flush();
    await store.tap();
    expect(store.snapshot()).toEqual({ step: 'idle', problem: null });
    const again = store.tap();
    await flush();
    expect(device.record).toHaveBeenCalledOnce();
    first.resolve();
    await Promise.all([opening, again]);
    expect(device.discard).toHaveBeenCalledOnce();
    expect(device.record).toHaveBeenCalledTimes(2);
    expect(store.snapshot().step).toBe('listening');
    expect(say).not.toHaveBeenCalled();
  });

  it('sends at once with a second tap', async () => {
    const { store, say, device } = talk();
    await store.tap();
    await store.tap();
    expect(device.finish).toHaveBeenCalledOnce();
    expect(say).toHaveBeenCalledOnce();
  });

  it('says why it could not listen', async () => {
    for (const permission of ['denied', 'blocked'] as const) {
      const { store, device } = talk({}, permission);
      await store.tap();
      expect(store.snapshot()).toEqual({ step: 'idle', problem: permission });
      expect(device.record).not.toHaveBeenCalled();
    }
    const silent = talk();
    await silent.store.tap();
    silent.speakFor(6000, -55);
    expect(silent.store.snapshot().problem).toBe('nothing');
    expect(silent.device.discard).toHaveBeenCalledOnce();
    expect(silent.say).not.toHaveBeenCalled();

    const lost = talk({ hear: () => Promise.reject(new Error()) });
    await lost.store.tap();
    await lost.store.tap();
    expect(lost.store.snapshot().problem).toBe('offline');
    lost.store.dismiss();
    expect(lost.store.snapshot().problem).toBeNull();
  });

  it('says nothing that was cancelled', async () => {
    const answer = deferred<string>();
    const { store, say } = talk({ hear: () => answer.promise });
    await store.tap();
    const finishing = store.tap();
    await store.cancel();
    answer.resolve('apaga tudo');
    await finishing;
    expect(say).not.toHaveBeenCalled();
    expect(store.snapshot()).toEqual({ step: 'idle', problem: null });
  });

  it('throws away the recording when the screen closes', async () => {
    const { store, device, say } = talk();
    await store.tap();
    await store.cancel();
    expect(device.discard).toHaveBeenCalledOnce();
    expect(say).not.toHaveBeenCalled();
  });

  it('keeps listening after the system asks for the permission', async () => {
    const { store, device } = talk();
    const answer = deferred<Permission>();
    device.allow.mockReturnValue(answer.promise);
    const tapping = store.tap();
    await store.leave();
    answer.resolve('granted');
    await tapping;
    expect(store.snapshot().step).toBe('listening');
    await store.leave();
    expect(store.snapshot().step).toBe('idle');
    expect(device.discard).toHaveBeenCalledOnce();
  });

  it('hears nothing when the second tap comes too soon', async () => {
    const { store, device, say } = talk();
    device.finish.mockResolvedValue(null);
    await store.tap();
    await store.tap();
    expect(store.snapshot()).toEqual({ step: 'idle', problem: 'nothing' });
    expect(say).not.toHaveBeenCalled();
  });

  it('goes quiet when the person wants to speak', async () => {
    const { store, device } = talk();
    const speaking = store.speak('Tudo certo.');
    await flush();
    expect(store.snapshot().step).toBe('speaking');
    await store.tap();
    await speaking;
    expect(device.silence).toHaveBeenCalledOnce();
    expect(store.snapshot().step).toBe('listening');
  });

  it('keeps the text when the voice fails', async () => {
    const { store } = talk({ speak: () => Promise.reject(new Error()) });
    await store.speak('Tudo certo.');
    expect(store.snapshot()).toEqual({ step: 'idle', problem: null });
  });

  it('does not speak over the person', async () => {
    const { store, device } = talk();
    await store.tap();
    await store.speak('Tudo certo.');
    expect(device.play).not.toHaveBeenCalled();
    expect(store.snapshot().step).toBe('listening');
  });
});
