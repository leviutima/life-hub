import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { Collection } from './collection';
import type { LocalRecord, SyncAnswer } from './record';
import { RecordStore, type RecordStorage } from './record-store';
import { Synchronizer, type SyncRequest } from './synchronizer';

class MemoryStorage implements RecordStorage {
  readonly owners = new Map<
    string,
    { cursor: number; records: Map<string, LocalRecord> }
  >();

  load(owner: string) {
    const saved = this.owners.get(owner);
    return Promise.resolve({
      cursor: saved?.cursor ?? 0,
      records: [...(saved?.records.values() ?? [])],
    });
  }

  save(owner: string, records: readonly LocalRecord[], cursor: number) {
    const saved = this.owners.get(owner) ?? { cursor, records: new Map() };
    records.forEach((record) =>
      saved.records.set(`${record.kind}/${record.id}`, record),
    );
    saved.cursor = cursor;
    this.owners.set(owner, saved);
    return Promise.resolve();
  }

  clear(owner: string) {
    this.owners.delete(owner);
    return Promise.resolve();
  }
}

const noteSchema = z.object({ title: z.string().min(1) });
const answer = (changes: Partial<SyncAnswer> = {}): SyncAnswer => ({
  reset: false,
  cursor: 1,
  more: false,
  records: [],
  rejected: [],
  ...changes,
});

describe('records', () => {
  let storage: MemoryStorage;
  let now: number;
  let store: RecordStore;
  let notes: Collection<{ title: string }>;
  const exchange = vi.fn<(request: SyncRequest) => Promise<SyncAnswer>>();
  let synchronizer: Synchronizer;

  const start = () => {
    store = new RecordStore(storage, () => now);
    notes = new Collection(store, 'task', noteSchema);
    synchronizer = new Synchronizer(store, exchange, () => now);
  };
  const titles = () => notes.list().map(({ title }) => title);
  const wire = (id: string, title: string | null, at: number) => ({
    kind: 'task',
    id,
    editedAt: new Date(at).toISOString(),
    data: title === null ? null : { title },
  });

  beforeEach(async () => {
    storage = new MemoryStorage();
    now = 1000;
    exchange.mockReset().mockResolvedValue(answer());
    start();
    await store.open('ana');
  });

  it('is still there after closing the app, with nothing sent', async () => {
    notes.put('n1', { title: 'Pão' });
    notes.put('n2', { title: 'Leite' });
    notes.remove('n2');
    await vi.waitFor(() =>
      expect(storage.owners.get('ana')?.records.get('task/n2')?.data).toBe(
        null,
      ),
    );
    start();
    await store.open('ana');

    expect(titles()).toEqual(['Pão']);
    expect(store.snapshot().pending).toBe(2);
  });

  it('keeps each person apart and forgets who signed out', async () => {
    notes.put('n1', { title: 'Da Ana' });
    await store.open('bia');
    expect(titles()).toEqual([]);

    await store.open('ana');
    expect(titles()).toEqual(['Da Ana']);
    await store.wipe();
    expect(titles()).toEqual([]);
    await store.open('ana');
    expect(titles()).toEqual([]);
  });

  it('keeps the same list until something of that kind changes', () => {
    notes.put('n1', { title: 'Pão' });
    const before = notes.list();
    store.write([{ kind: 'goal', id: 'g1', data: {} }]);
    expect(notes.list()).toBe(before);
    notes.update('n1', { title: 'Pães' });
    expect(titles()).toEqual(['Pães']);
  });

  it('gives every edit a later time, even with the clock going back', () => {
    notes.put('n1', { title: 'a' });
    now = 10;
    notes.put('n1', { title: 'b' });
    expect(store.unsent(new Set(), 1)[0]!.editedAt).toBe(
      new Date(1001).toISOString(),
    );
  });

  it('sends what changed and receives the rest', async () => {
    notes.put('n1', { title: 'Meu' });
    exchange.mockResolvedValueOnce(
      answer({ cursor: 7, records: [wire('n2', 'Do servidor', 500)] }),
    );
    await synchronizer.sync();

    expect(exchange).toHaveBeenCalledExactlyOnceWith({
      cursor: 0,
      changes: [wire('n1', 'Meu', 1000)],
    });
    expect(titles()).toEqual(['Meu', 'Do servidor']);
    expect(store.snapshot().pending).toBe(0);
    expect(store.position()).toBe(7);
    expect(synchronizer.snapshot()).toMatchObject({
      syncedAt: 1000,
      error: null,
    });
  });

  it('accepts a newer version from the server in place of its own', async () => {
    notes.put('n1', { title: 'Antigo' });
    exchange.mockResolvedValueOnce(
      answer({ records: [wire('n1', 'Novo', 5000)] }),
    );
    await synchronizer.sync();
    expect(titles()).toEqual(['Novo']);
  });

  it('keeps and sends again what was edited while it was sending', async () => {
    notes.put('n1', { title: 'Primeiro' });
    exchange.mockImplementationOnce(() => {
      now = 2000;
      notes.put('n1', { title: 'Segundo' });
      return Promise.resolve(answer());
    });
    await synchronizer.sync();

    expect(exchange).toHaveBeenCalledTimes(2);
    expect(exchange.mock.calls[1]![0].changes).toEqual([
      wire('n1', 'Segundo', 2000),
    ]);
    expect(titles()).toEqual(['Segundo']);
  });

  it('keeps everything when the server cannot be reached', async () => {
    notes.put('n1', { title: 'Guardado' });
    exchange.mockRejectedValueOnce(new Error('offline'));
    await synchronizer.sync();
    expect(titles()).toEqual(['Guardado']);
    expect(store.snapshot().pending).toBe(1);
    expect(synchronizer.snapshot().error).not.toBeNull();

    await synchronizer.sync();
    expect(store.snapshot().pending).toBe(0);
    expect(synchronizer.snapshot().error).toBeNull();
  });

  it('sends everything again when the server went back in time', async () => {
    exchange.mockResolvedValueOnce(
      answer({
        cursor: 9,
        records: [wire('n1', 'Velho', 5), wire('n2', null, 6)],
      }),
    );
    await synchronizer.sync();
    exchange.mockResolvedValueOnce(
      answer({ reset: true, cursor: 0, more: true }),
    );
    await synchronizer.sync();

    expect(exchange.mock.calls.at(-1)![0]).toEqual({
      cursor: 0,
      changes: [wire('n1', 'Velho', 5), wire('n2', null, 6)],
    });
  });

  it('does not insist on something the server refuses', async () => {
    notes.put('bad', { title: 'Ruim' });
    exchange.mockResolvedValue(
      answer({ rejected: [{ kind: 'task', id: 'bad' }] }),
    );
    await synchronizer.sync();
    expect(exchange).toHaveBeenCalledTimes(1);
    expect(synchronizer.snapshot().refused).toBe(1);
    expect(titles()).toEqual(['Ruim']);
  });

  it('asks again when a change may have missed the running sync', async () => {
    let respond = (_: SyncAnswer) => {};
    exchange
      .mockReturnValueOnce(new Promise((resolve) => (respond = resolve)))
      .mockResolvedValueOnce(answer({ records: [wire('n1', 'Novo', 5)] }));
    const running = synchronizer.sync();
    const refreshing = synchronizer.refresh();
    respond(answer());
    await Promise.all([running, refreshing]);
    expect(exchange).toHaveBeenCalledTimes(2);
    expect(titles()).toEqual(['Novo']);
  });

  it('drops an answer that arrives after signing out', async () => {
    let respond = (_: SyncAnswer) => {};
    exchange.mockReturnValueOnce(new Promise((resolve) => (respond = resolve)));
    const syncing = synchronizer.sync();
    await store.open('bia');
    respond(answer({ records: [wire('n1', 'Da Ana', 5)] }));
    await syncing;
    expect(titles()).toEqual([]);
  });

  it('says when the phone could not keep the data', async () => {
    vi.spyOn(storage, 'save').mockRejectedValueOnce(new Error('disk full'));
    notes.put('n1', { title: 'Pão' });
    await vi.waitFor(() => expect(store.snapshot().storageFailed).toBe(true));

    vi.spyOn(storage, 'load').mockRejectedValueOnce(new Error('broken'));
    await store.open('bia');
    expect(store.snapshot()).toMatchObject({
      owner: null,
      storageFailed: true,
    });
  });
});
