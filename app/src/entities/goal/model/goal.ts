import { z } from 'zod';

export const goalSchema = z.object({
  title: z.string().trim().min(1).max(200),
  notes: z.string().max(2000),
  area: z.string().nullable(),
  deadline: z.string().nullable(),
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
  focusedAt: z.string().nullable(),
  doneAt: z.string().nullable(),
  createdAt: z.string(),
});

export type GoalData = z.infer<typeof goalSchema>;
export type Goal = GoalData & { id: string };
export type NumberMeasure = Extract<GoalData['measure'], { kind: 'number' }>;

export interface LinkedTask {
  goalId: string | null;
  repeat: object | null;
  doneAt: string | null;
}

export interface CountedBook {
  doneAt: string | null;
}

export interface GoalProgress {
  done: number;
  total: number;
  unit: string;
  percent: number;
}

export function progressOf(
  goal: Goal,
  tasks: readonly LinkedTask[],
  books: readonly CountedBook[],
): GoalProgress {
  const linked = tasks.filter(({ goalId }) => goalId === goal.id);
  const completed = linked.filter(({ doneAt }) => doneAt).length;
  const { measure } = goal;
  if (measure.kind === 'tasks') {
    const total = linked.filter(({ repeat }) => !repeat).length;
    return progress(completed, total, total === 1 ? 'tarefa' : 'tarefas');
  }
  const finished = books.filter(
    ({ doneAt }) => doneAt && doneAt >= goal.createdAt,
  ).length;
  return progress(
    measure.current +
      (measure.countTasks ? completed : 0) +
      (measure.countBooks ? finished : 0),
    measure.target,
    measure.unit,
  );
}

export function focusedGoal(goals: readonly Goal[]): Goal | undefined {
  return goals
    .filter(({ focusedAt, doneAt }) => focusedAt && !doneAt)
    .sort((a, b) => b.focusedAt!.localeCompare(a.focusedAt!))[0];
}

export function byDeadline(a: Goal, b: Goal): number {
  return (
    (a.deadline ?? '9').localeCompare(b.deadline ?? '9') ||
    a.createdAt.localeCompare(b.createdAt)
  );
}

function progress(done: number, total: number, unit: string): GoalProgress {
  const percent = total > 0 ? (done / total) * 100 : 0;
  return { done, total, unit, percent: Math.min(100, Math.max(0, percent)) };
}
