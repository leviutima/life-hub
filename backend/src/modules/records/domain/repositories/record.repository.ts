import type { RecordKey, StoredRecord } from '../entities/record.entity.js';

export interface OwnedRecords {
  lastVersion(): Promise<number>;
  find(keys: readonly RecordKey[]): Promise<StoredRecord[]>;
  existing(kinds: readonly string[]): Promise<StoredRecord[]>;
  save(records: readonly StoredRecord[]): Promise<void>;
  after(version: number, limit: number): Promise<StoredRecord[]>;
}

export abstract class RecordRepository {
  abstract exclusively<T>(
    owner: string,
    work: (records: OwnedRecords) => Promise<T>,
  ): Promise<T>;
}
