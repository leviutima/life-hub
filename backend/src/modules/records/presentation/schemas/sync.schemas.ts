import { z } from 'zod';
import type { SyncedRecords } from '../../application/use-cases/sync-records.use-case.js';
import {
  type RecordChange,
  type RecordData,
  type RecordKey,
  RecordKind,
} from '../../domain/entities/record.entity.js';
import { recordDataSchemas } from '../../domain/record-data.schemas.js';

export const MAX_SYNC_CHANGES = 100;

const recordSchema = z.object({
  kind: z.string().min(1).max(40),
  id: z.string().regex(/^[\w:-]{1,100}$/),
  editedAt: z.iso.datetime(),
  data: z.record(z.string(), z.unknown()).nullable(),
});

export const syncRequestSchema = z.object({
  cursor: z.number().int().min(0).max(2_147_483_647),
  changes: z.array(recordSchema).max(MAX_SYNC_CHANGES),
});

export type SyncRequest = z.infer<typeof syncRequestSchema>;

export const syncResponseSchema = z.object({
  reset: z.boolean().meta({
    description: 'The phone is ahead of the server and must send everything',
  }),
  cursor: z.number().int(),
  more: z.boolean(),
  records: z.array(recordSchema),
  rejected: z.array(z.object({ kind: z.string(), id: z.string() })),
});

export type SyncResponse = z.infer<typeof syncResponseSchema>;

export interface CheckedChanges {
  valid: RecordChange[];
  rejected: RecordKey[];
}

const kinds = z.enum(RecordKind);

export function checkChanges(changes: SyncRequest['changes']): CheckedChanges {
  const checked: CheckedChanges = { valid: [], rejected: [] };
  for (const { kind, id, editedAt, data } of changes) {
    const known = kinds.safeParse(kind);
    const parsed =
      known.success && recordDataSchemas[known.data].nullable().safeParse(data);
    if (parsed && parsed.success) {
      checked.valid.push({
        kind,
        id,
        editedAt: new Date(editedAt),
        data: parsed.data as RecordData | null,
      });
    } else {
      checked.rejected.push({ kind, id });
    }
  }
  return checked;
}

export function toSyncResponse(
  { reset, cursor, more, records }: SyncedRecords,
  rejected: RecordKey[],
): SyncResponse {
  return {
    reset,
    cursor,
    more,
    records: records.map(({ kind, id, editedAt, data }) => ({
      kind,
      id,
      editedAt: editedAt.toISOString(),
      data,
    })),
    rejected,
  };
}
