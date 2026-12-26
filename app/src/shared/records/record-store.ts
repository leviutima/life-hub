import {
  keyOf,
  type LocalRecord,
  type RecordKind,
  type SyncAnswer,
  type WireRecord,
} from './record';

export interface SavedRecords {
  cursor: number;
  records: LocalRecord[];
}

export interface RecordStorage {
  load(owner: string): Promise<SavedRecords>;
  save(
    owner: string,
    records: readonly LocalRecord[],
    cursor: number,
  ): Promise<void>;
  clear(owner: string): Promise<void>;
}

export interface RecordsState {
  owner: string | null;
  pending: number;
  edits: number;
  storageFailed: boolean;
}

const CLOSED: RecordsState = {
  owner: null,
  pending: 0,
  edits: 0,
  storageFailed: false,
};
const NOTHING: readonly LocalRecord[] = [];

export class RecordStore {
  private records = new Map<string, LocalRecord>();
  private lists = new Map<string, readonly LocalRecord[]>();
  private cursor = 0;
  private edits = 0;
  private opening: string | null = null;
  private state: RecordsState = CLOSED;
  private writing: Promise<void> = Promise.resolve();
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly storage: RecordStorage,
    private readonly now: () => number = Date.now,
  ) {}

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): RecordsState => this.state;

  async open(owner: string): Promise<void> {
    if (this.opening === owner) {
      return;
    }
    this.close();
    this.opening = owner;
    await this.writing;
    const saved = await this.storage.load(owner).catch(() => null);
    if (this.opening !== owner) {
      return;
    }
    if (saved === null) {
      this.opening = null;
      this.publish({ storageFailed: true });
      return;
    }
    this.records = new Map(
      saved.records.map((record) => [keyOf(record), record]),
    );
    this.cursor = saved.cursor;
    this.lists.clear();
    this.publish({ owner, storageFailed: false });
  }

  close(): void {
    this.opening = null;
    this.records = new Map();
    this.lists.clear();
    this.cursor = 0;
    this.edits = 0;
    this.publish({ owner: null, storageFailed: false });
  }

  async wipe(): Promise<void> {
    const { owner } = this.state;
    this.close();
    if (owner !== null) {
      const clearing = this.writing.then(() => this.storage.clear(owner));
      this.writing = clearing.catch(() => undefined);
      await clearing;
    }
  }

  list(kind: RecordKind): readonly LocalRecord[] {
    if (this.state.owner === null) {
      return NOTHING;
    }
    let list = this.lists.get(kind);
    if (!list) {
      list = [...this.records.values()].filter(
        (record) => record.kind === kind && record.data !== null,
      );
      this.lists.set(kind, list);
    }
    return list;
  }

  find(kind: RecordKind, id: string): LocalRecord | undefined {
    const record = this.records.get(keyOf({ kind, id }));
    return record?.data ? record : undefined;
  }

  write(
    changes: readonly { kind: RecordKind; id: string; data: object | null }[],
  ): void {
    if (this.state.owner === null) {
      return;
    }
    this.edits += 1;
    this.keep(
      changes.map(({ kind, id, data }) => {
        const previous = this.records.get(keyOf({ kind, id }));
        const editedAt = Math.max(
          this.now(),
          previous ? Date.parse(previous.editedAt) + 1 : 0,
        );
        return {
          kind,
          id,
          data: data as LocalRecord['data'],
          editedAt: new Date(editedAt).toISOString(),
          dirty: true,
        };
      }),
    );
  }

  position(): number {
    return this.cursor;
  }

  unsent(except: ReadonlySet<string>, limit: number): LocalRecord[] {
    const found: LocalRecord[] = [];
    for (const [key, record] of this.records) {
      if (found.length === limit) {
        break;
      }
      if (record.dirty && !except.has(key)) {
        found.push(record);
      }
    }
    return found;
  }

  settle(
    owner: string,
    sent: readonly LocalRecord[],
    { cursor, records, rejected }: SyncAnswer,
  ): void {
    if (this.state.owner !== owner) {
      return;
    }
    const refused = new Set(rejected.map(keyOf));
    const changed = new Map<string, LocalRecord>();
    for (const record of sent) {
      const key = keyOf(record);
      if (!refused.has(key) && this.records.get(key) === record) {
        changed.set(key, { ...record, dirty: false });
      }
    }
    for (const incoming of records) {
      const key = keyOf(incoming);
      const current = changed.get(key) ?? this.records.get(key);
      if (!current?.dirty || incoming.editedAt >= current.editedAt) {
        changed.set(key, toLocal(incoming));
      }
    }
    this.cursor = cursor;
    this.keep([...changed.values()]);
  }

  sendEverything(owner: string): void {
    if (this.state.owner !== owner) {
      return;
    }
    this.cursor = 0;
    this.keep(
      [...this.records.values()].map((record) => ({ ...record, dirty: true })),
    );
  }

  private keep(records: readonly LocalRecord[]): void {
    const { owner } = this.state;
    if (owner === null) {
      return;
    }
    for (const record of records) {
      this.records.set(keyOf(record), record);
      this.lists.delete(record.kind);
    }
    this.persist(owner, records, this.cursor);
    this.publish({});
  }

  private persist(
    owner: string,
    records: readonly LocalRecord[],
    cursor: number,
  ): void {
    this.writing = this.writing
      .then(() => this.storage.save(owner, records, cursor))
      .catch(() => {
        if (this.state.owner === owner) {
          this.publish({ storageFailed: true });
        }
      });
  }

  private publish(
    changes: Partial<Pick<RecordsState, 'owner' | 'storageFailed'>>,
  ): void {
    let pending = 0;
    for (const { dirty } of this.records.values()) {
      pending += dirty ? 1 : 0;
    }
    this.state = { ...this.state, ...changes, pending, edits: this.edits };
    this.listeners.forEach((listener) => listener());
  }
}

function toLocal({ kind, id, editedAt, data }: WireRecord): LocalRecord {
  return { kind, id, editedAt, data, dirty: false };
}
