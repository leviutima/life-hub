import { expect, it } from 'vitest';
import { byDeadline, focusedGoal, progressOf, type Goal } from './goal';

const goal = (id: string, changes: Partial<Goal> = {}): Goal => ({
  id,
  title: id,
  notes: '',
  area: null,
  deadline: null,
  measure: { kind: 'tasks' },
  focusedAt: null,
  doneAt: null,
  createdAt: '2026-12-01T15:00:00.000Z',
  ...changes,
});
const task = (goalId: string, done: boolean, repeats = false) => ({
  goalId,
  doneAt: done ? '2026-12-26T15:00:00.000Z' : null,
  repeat: repeats ? {} : null,
});

it('advances with the tasks linked to it', () => {
  const tasks = [
    task('g', true),
    task('g', false),
    task('g', false, true),
    task('other', true),
  ];
  expect(progressOf(goal('g'), tasks, [])).toEqual({
    done: 1,
    total: 2,
    unit: 'tarefas',
    percent: 50,
  });
  expect(progressOf(goal('empty'), tasks, []).percent).toBe(0);
});

it('measures by a number, adding the tasks only when asked', () => {
  const measured = (countTasks: boolean) =>
    goal('g', {
      measure: {
        kind: 'number',
        current: 10,
        target: 12,
        unit: 'livros',
        countTasks,
        countBooks: false,
      },
    });
  const tasks = [task('g', true), task('g', true), task('g', true)];
  expect(progressOf(measured(false), tasks, []).done).toBe(10);
  expect(progressOf(measured(true), tasks, [])).toMatchObject({
    done: 13,
    percent: 100,
  });
});

it('adds the books finished since it was created, when asked', () => {
  const books = [
    { doneAt: '2026-11-30T15:00:00.000Z' },
    { doneAt: '2026-12-20T15:00:00.000Z' },
    { doneAt: null },
  ];
  const reading = (countBooks: boolean) =>
    goal('g', {
      measure: {
        kind: 'number',
        current: 2,
        target: 12,
        unit: 'livros',
        countTasks: false,
        countBooks,
      },
    });
  expect(progressOf(reading(true), [], books).done).toBe(3);
  expect(progressOf(reading(false), [], books).done).toBe(2);
});

it('focuses on the last goal chosen that is still open', () => {
  const goals = [
    goal('old', { focusedAt: '2026-12-01T00:00:00.000Z' }),
    goal('new', { focusedAt: '2026-12-02T00:00:00.000Z' }),
    goal('done', {
      focusedAt: '2026-12-03T00:00:00.000Z',
      doneAt: '2026-12-04T00:00:00.000Z',
    }),
  ];
  expect(focusedGoal(goals)?.id).toBe('new');
  expect(focusedGoal([goal('none')])).toBeUndefined();
});

it('orders by deadline, with no deadline at the end', () => {
  const goals = [goal('b'), goal('a', { deadline: '2027-01-01' })];
  expect(goals.sort(byDeadline).map(({ id }) => id)).toEqual(['a', 'b']);
});
