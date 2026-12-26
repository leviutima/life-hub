import { Injectable } from '@nestjs/common';
import {
  keyOf,
  type RecordChange,
  replaces,
  type StoredRecord,
} from '../../domain/entities/record.entity.js';
import {
  type OwnedRecords,
  RecordRepository,
} from '../../domain/repositories/record.repository.js';

export const SYNC_PAGE_SIZE = 500;

export interface SyncRecordsInput {
  owner: string;
  cursor: number;
  changes: readonly RecordChange[];
}

export interface SyncedRecords {
  reset: boolean;
  cursor: number;
  more: boolean;
  records: StoredRecord[];
}

@Injectable()
export class SyncRecordsUseCase {
  constructor(private readonly repository: RecordRepository) {}

  execute({
    owner,
    cursor,
    changes,
  }: SyncRecordsInput): Promise<SyncedRecords> {
    return this.repository.exclusively(owner, async (records) => {
      const lastVersion = await records.lastVersion();
      if (cursor > lastVersion) {
        return { reset: true, cursor: 0, more: true, records: [] };
      }
      const accepted = await this.accept(records, changes, lastVersion);
      const page = await records.after(cursor, SYNC_PAGE_SIZE + 1);
      const visible = page.slice(0, SYNC_PAGE_SIZE);
      return {
        reset: false,
        cursor: visible.at(-1)?.version ?? cursor,
        more: page.length > SYNC_PAGE_SIZE,
        records: visible.filter((record) => !accepted.has(keyOf(record))),
      };
    });
  }

  private async accept(
    records: OwnedRecords,
    changes: readonly RecordChange[],
    lastVersion: number,
  ): Promise<Set<string>> {
    const stored = new Map(
      (await records.find(changes)).map((record) => [keyOf(record), record]),
    );
    const newest = new Map<string, RecordChange>();
    for (const change of changes) {
      const key = keyOf(change);
      if (replaces(change, newest.get(key) ?? stored.get(key))) {
        newest.set(key, change);
      }
    }
    await records.save(
      [...newest.values()].map((change, index) => ({
        ...change,
        version: lastVersion + index + 1,
      })),
    );
    return new Set(newest.keys());
  }
}
