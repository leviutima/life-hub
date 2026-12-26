export const RecordKind = {
  TASK: 'task',
  HABIT: 'habit',
  HABIT_CHECK: 'habit_check',
  GOAL: 'goal',
} as const;

export type RecordKind = (typeof RecordKind)[keyof typeof RecordKind];

export type RecordData = Record<string, unknown>;

export interface RecordKey {
  kind: string;
  id: string;
}

export interface RecordChange extends RecordKey {
  editedAt: Date;
  data: RecordData | null;
}

export interface StoredRecord extends RecordChange {
  version: number;
}

export function keyOf({ kind, id }: RecordKey): string {
  return `${kind}/${id}`;
}

export function replaces(
  change: RecordChange,
  current: RecordChange | undefined,
): boolean {
  return !current || change.editedAt > current.editedAt;
}
