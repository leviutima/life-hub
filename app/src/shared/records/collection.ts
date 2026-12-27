import type { z } from 'zod';
import type { LocalRecord, RecordKind } from './record';
import type { RecordStore } from './record-store';

export type Item<T> = T & { id: string };

export interface Change<T> {
  id: string;
  data: T | null;
}

export class Collection<T extends object> {
  private readonly items = new WeakMap<LocalRecord, Item<T> | null>();
  private readonly lists = new WeakMap<
    readonly LocalRecord[],
    readonly Item<T>[]
  >();

  constructor(
    private readonly store: RecordStore,
    readonly kind: RecordKind,
    private readonly schema: z.ZodType<T>,
  ) {}

  readonly list = (): readonly Item<T>[] => {
    const records = this.store.list(this.kind);
    let list = this.lists.get(records);
    if (!list) {
      list = records.flatMap((record) => this.read(record) ?? []);
      this.lists.set(records, list);
    }
    return list;
  };

  find(id: string): Item<T> | undefined {
    const record = this.store.find(this.kind, id);
    return record && (this.read(record) ?? undefined);
  }

  put(id: string, data: T): void {
    this.write([{ id, data }]);
  }

  update(id: string, changes: Partial<T>): void {
    const current = this.find(id);
    if (current) {
      this.put(id, this.schema.parse({ ...current, ...changes }));
    }
  }

  remove(id: string): void {
    this.write([{ id, data: null }]);
  }

  write(changes: readonly Change<T>[]): void {
    this.store.write(
      changes.map(({ id, data }) => ({
        kind: this.kind,
        id,
        data: data && this.schema.parse(data),
      })),
    );
  }

  private read(record: LocalRecord): Item<T> | null {
    let item = this.items.get(record);
    if (item === undefined) {
      const parsed = this.schema.safeParse(record.data);
      item = parsed.success ? { ...parsed.data, id: record.id } : null;
      this.items.set(record, item);
    }
    return item;
  }
}
