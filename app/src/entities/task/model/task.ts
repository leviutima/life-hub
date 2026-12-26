import { z } from 'zod';

export const taskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  notes: z.string().max(2000),
  area: z.string().nullable(),
  day: z.string().nullable(),
  time: z.string().nullable(),
  reminder: z.number().nullable(),
  repeat: z
    .object({
      unit: z.enum(['day', 'week', 'month', 'year']),
      interval: z.number(),
      weekdays: z.array(z.number()),
      monthDay: z.number().nullable(),
    })
    .nullable(),
  goalId: z.string().nullable(),
  seriesId: z.string().nullable(),
  doneAt: z.string().nullable(),
  createdAt: z.string(),
});

export type TaskData = z.infer<typeof taskSchema>;
export type Task = TaskData & { id: string };

export function newTask(
  title: string,
  createdAt: string,
  changes: Partial<TaskData> = {},
): TaskData {
  return {
    title,
    notes: '',
    area: null,
    day: null,
    time: null,
    reminder: null,
    repeat: null,
    goalId: null,
    seriesId: null,
    doneAt: null,
    createdAt,
    ...changes,
  };
}
