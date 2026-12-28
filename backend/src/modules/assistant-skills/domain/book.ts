import type { z } from 'zod';
import {
  RecordKind,
  type StoredRecord,
} from '../../records/domain/entities/record.entity.js';
import {
  goalDataSchema,
  habitCheckDataSchema,
  habitDataSchema,
  taskDataSchema,
} from '../../records/domain/record-data.schemas.js';

export type TaskData = z.infer<typeof taskDataSchema>;
export type Task = TaskData & { id: string };
export type Habit = z.infer<typeof habitDataSchema> & { id: string };
export type HabitCheck = z.infer<typeof habitCheckDataSchema> & { id: string };
export type Goal = z.infer<typeof goalDataSchema> & { id: string };

export interface Book {
  tasks: Task[];
  habits: Habit[];
  checks: HabitCheck[];
  goals: Goal[];
}

export const BOOK_KINDS = [
  RecordKind.TASK,
  RecordKind.HABIT,
  RecordKind.HABIT_CHECK,
  RecordKind.GOAL,
] as const;

export function bookOf(records: readonly StoredRecord[]): Book {
  const read = <T extends object>(kind: RecordKind, schema: z.ZodType<T>) =>
    records
      .filter((record) => record.kind === kind)
      .flatMap(({ id, data }) => {
        const parsed = schema.safeParse(data);
        return parsed.success ? [{ ...parsed.data, id }] : [];
      });
  return {
    tasks: read(RecordKind.TASK, taskDataSchema),
    habits: read(RecordKind.HABIT, habitDataSchema),
    checks: read(RecordKind.HABIT_CHECK, habitCheckDataSchema),
    goals: read(RecordKind.GOAL, goalDataSchema),
  };
}
