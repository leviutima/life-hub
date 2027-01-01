import type { z } from 'zod';
import {
  RecordKind,
  type StoredRecord,
} from '../../records/domain/entities/record.entity.js';
import {
  bookDataSchema,
  dayOffDataSchema,
  goalDataSchema,
  habitCheckDataSchema,
  habitDataSchema,
  habitSkipDataSchema,
  taskDataSchema,
} from '../../records/domain/record-data.schemas.js';

export type TaskData = z.infer<typeof taskDataSchema>;
export type Task = TaskData & { id: string };
export type Habit = z.infer<typeof habitDataSchema> & { id: string };
export type HabitCheck = z.infer<typeof habitCheckDataSchema> & { id: string };
export type HabitSkip = z.infer<typeof habitSkipDataSchema> & { id: string };
export type DayOff = z.infer<typeof dayOffDataSchema> & { id: string };
export type LibraryBook = z.infer<typeof bookDataSchema> & { id: string };
export type Goal = z.infer<typeof goalDataSchema> & { id: string };

export interface Book {
  tasks: Task[];
  habits: Habit[];
  checks: HabitCheck[];
  skips: HabitSkip[];
  daysOff: DayOff[];
  goals: Goal[];
  library: LibraryBook[];
}

export const BOOK_KINDS = [
  RecordKind.TASK,
  RecordKind.HABIT,
  RecordKind.HABIT_CHECK,
  RecordKind.HABIT_SKIP,
  RecordKind.DAY_OFF,
  RecordKind.GOAL,
  RecordKind.BOOK,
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
    skips: read(RecordKind.HABIT_SKIP, habitSkipDataSchema),
    daysOff: read(RecordKind.DAY_OFF, dayOffDataSchema),
    goals: read(RecordKind.GOAL, goalDataSchema),
    library: read(RecordKind.BOOK, bookDataSchema),
  };
}
