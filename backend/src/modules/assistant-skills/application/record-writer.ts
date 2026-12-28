import {
  keyOf,
  type StoredRecord,
} from '../../records/domain/entities/record.entity.js';
import type { OwnedRecords } from '../../records/domain/repositories/record.repository.js';
import type { RecordWrite } from '../domain/skill.js';

export interface Written {
  before: StoredRecord | undefined;
  after: StoredRecord;
}

export async function write(
  records: OwnedRecords,
  writes: readonly RecordWrite[],
  now: Date,
): Promise<Written[]> {
  const stored = new Map(
    (await records.find(writes)).map((record) => [keyOf(record), record]),
  );
  const version = await records.lastVersion();
  const written = writes.map((change, index) => {
    const before = stored.get(keyOf(change));
    const editedAt = new Date(
      Math.max(now.getTime(), before ? before.editedAt.getTime() + 1 : 0),
    );
    return {
      before,
      after: { ...change, editedAt, version: version + index + 1 },
    };
  });
  await records.save(written.map(({ after }) => after));
  return written;
}
