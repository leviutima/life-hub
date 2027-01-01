import { z } from 'zod';
import { RecordKind } from './entities/record.entity.js';

const day = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const moment = z.iso.datetime();
const title = z.string().trim().min(1).max(200);
const notes = z.string().max(2000);
const area = z.string().min(1).max(40).nullable();
const reference = z.string().min(1).max(100);
const weekdays = z.array(z.number().int().min(0).max(6)).max(7);

const repeatSchema = z.object({
  unit: z.enum(['day', 'week', 'month', 'year']),
  interval: z.number().int().min(1).max(99),
  weekdays,
  monthDay: z.number().int().min(1).max(31).nullable(),
});

export const taskDataSchema = z.object({
  title,
  notes,
  area,
  day: day.nullable(),
  time: time.nullable(),
  reminder: z.number().int().min(0).max(43_200).nullable(),
  repeat: repeatSchema.nullable(),
  goalId: reference.nullable(),
  seriesId: reference.nullable(),
  doneAt: moment.nullable(),
  createdAt: moment,
});

export const habitDataSchema = z.object({
  title,
  weekdays: weekdays.min(1),
  time: time.nullable(),
  archived: z.boolean(),
  createdAt: moment,
});

export const habitCheckDataSchema = z.object({ habitId: reference, day });

export const habitSkipDataSchema = z.object({
  habitId: reference,
  day,
  reason: z.enum(['tired', 'no_time', 'unexpected', 'unwilling']),
});

export const dayOffDataSchema = z.object({ day });

export const goalDataSchema = z.object({
  title,
  notes,
  area,
  deadline: day.nullable(),
  measure: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('tasks') }),
    z.object({
      kind: z.literal('number'),
      current: z.number().min(-1e12).max(1e12),
      target: z.number().positive().max(1e12),
      unit: z.string().max(40),
      countTasks: z.boolean(),
      countBooks: z.boolean().default(false),
    }),
  ]),
  focusedAt: moment.nullable(),
  doneAt: moment.nullable(),
  createdAt: moment,
});

export const bookDataSchema = z.object({
  title,
  author: z.string().max(200),
  status: z.enum(['queue', 'reading', 'done']),
  pages: z.number().int().min(1).max(100_000).nullable(),
  startedAt: moment.nullable(),
  doneAt: moment.nullable(),
  file: z
    .object({
      size: z.number().int().positive(),
      hash: z.string().regex(/^[0-9a-f]{64}$/),
      cover: z.boolean(),
    })
    .nullable(),
  createdAt: moment,
});

export const bookProgressDataSchema = z.object({
  bookId: reference,
  percent: z.number().min(0).max(100),
  at: moment,
});

export const impulseDataSchema = z.object({
  title,
  reason: notes,
  alternatives: z.array(z.string().trim().min(1).max(120)).max(12),
  freeDays: weekdays,
  cost: z.number().min(0).max(1e6).nullable(),
  archived: z.boolean(),
  createdAt: moment,
});

export const impulseEntryDataSchema = z.object({
  impulseId: reference,
  at: moment,
  pauseUntil: moment.nullable(),
  outcome: z.enum(['resisted', 'gave_in']).nullable(),
  free: z.boolean(),
  place: z.string().min(1).max(40).nullable(),
  feeling: z.string().min(1).max(40).nullable(),
});

export const impulseDayDataSchema = z.object({ day });

export const rewardDataSchema = z.object({
  title,
  level: z.number().int().min(1).max(100),
  claimedAt: moment.nullable(),
  createdAt: moment,
});

export const recordDataSchemas: Record<RecordKind, z.ZodType> = {
  [RecordKind.TASK]: taskDataSchema,
  [RecordKind.HABIT]: habitDataSchema,
  [RecordKind.HABIT_CHECK]: habitCheckDataSchema,
  [RecordKind.HABIT_SKIP]: habitSkipDataSchema,
  [RecordKind.DAY_OFF]: dayOffDataSchema,
  [RecordKind.GOAL]: goalDataSchema,
  [RecordKind.BOOK]: bookDataSchema,
  [RecordKind.BOOK_PROGRESS]: bookProgressDataSchema,
  [RecordKind.IMPULSE]: impulseDataSchema,
  [RecordKind.IMPULSE_ENTRY]: impulseEntryDataSchema,
  [RecordKind.IMPULSE_DAY]: impulseDayDataSchema,
  [RecordKind.REWARD]: rewardDataSchema,
};
