import { expect, it } from 'vitest';
import type { Habit } from '@/entities/habit/model/habit';
import type { Task } from '@/entities/task/model/task';
import { habitsOn, tasksOn, weekAround } from './day-plan';

const MONDAY = '2026-12-28';
const TUESDAY = '2026-12-29';

const task = (id: string, day: string | null, doneAt: string | null = null) =>
  ({
    id,
    title: id,
    day,
    time: null,
    doneAt,
    createdAt: '2026-12-01T15:00:00.000Z',
  }) as Task;

const habit = (id: string, weekdays: number[], createdAt: string): Habit => ({
  id,
  title: id,
  weekdays,
  time: null,
  archived: false,
  createdAt,
});

const tasks = [
  task('late', '2026-12-27'),
  task('today', MONDAY),
  task('tomorrow', TUESDAY),
  task('someday', null),
  task('done', '2026-12-27', '2026-12-28T15:00:00.000Z'),
];

it('shows the week from Sunday to Saturday, marking days with open tasks', () => {
  const week = weekAround(MONDAY, tasks);
  expect(week.map(({ day }) => day)).toEqual([
    '2026-12-27',
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
  ]);
  expect(week.filter(({ busy }) => busy).map(({ day }) => day)).toEqual([
    '2026-12-27',
    MONDAY,
    TUESDAY,
  ]);
  expect(weekAround('2027-01-02', [])[0]?.day).toBe('2026-12-27');
  expect(weekAround('2027-01-03', [])[0]?.day).toBe('2027-01-03');
});

it('brings late and finished tasks along with the ones of today', () => {
  expect(tasksOn(tasks, MONDAY, MONDAY).map(({ id }) => id)).toEqual([
    'late',
    'today',
    'done',
  ]);
});

it('shows only what belongs to another day', () => {
  expect(tasksOn(tasks, TUESDAY, MONDAY).map(({ id }) => id)).toEqual([
    'tomorrow',
  ]);
  expect(tasksOn(tasks, '2026-12-27', MONDAY).map(({ id }) => id)).toEqual([
    'late',
  ]);
});

it('leaves out habits of other weekdays or not created yet', () => {
  const habits = [
    habit('monday', [1], '2026-12-01T15:00:00.000Z'),
    habit('tuesday', [2], '2026-12-01T15:00:00.000Z'),
    habit('new', [1], '2026-12-29T15:00:00.000Z'),
  ];
  expect(habitsOn(habits, MONDAY).map(({ id }) => id)).toEqual(['monday']);
});
