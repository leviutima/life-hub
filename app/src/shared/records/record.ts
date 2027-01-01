import { z } from 'zod';

export type RecordKind =
  | 'task'
  | 'habit'
  | 'habit_check'
  | 'habit_skip'
  | 'day_off'
  | 'goal'
  | 'book'
  | 'book_progress'
  | 'impulse'
  | 'impulse_entry'
  | 'impulse_day'
  | 'reward';

export const wireRecordSchema = z.object({
  kind: z.string(),
  id: z.string(),
  editedAt: z.string(),
  data: z.record(z.string(), z.unknown()).nullable(),
});

export type WireRecord = z.infer<typeof wireRecordSchema>;

export interface LocalRecord extends WireRecord {
  dirty: boolean;
}

export const syncAnswerSchema = z.object({
  reset: z.boolean(),
  cursor: z.number(),
  more: z.boolean(),
  records: z.array(wireRecordSchema),
  rejected: z.array(z.object({ kind: z.string(), id: z.string() })),
});

export type SyncAnswer = z.infer<typeof syncAnswerSchema>;

export function keyOf({ kind, id }: { kind: string; id: string }): string {
  return `${kind}/${id}`;
}
