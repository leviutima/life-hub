import { describe, expect, it } from 'vitest';
import { EVERY_DAY, type Habit } from './habit';
import { blocksOf, isDayOff, momentOfRoutine, routineOf } from './routine';

const MONDAY = '2026-12-28';
const habit = (
  id: string,
  time: string | null,
  changes: Partial<Habit> = {},
): Habit => ({
  id,
  title: id,
  weekdays: EVERY_DAY,
  time,
  archived: false,
  createdAt: '2026-12-01T15:00:00.000Z',
  ...changes,
});
const habits = [
  habit('water', null),
  habit('read', '21:45'),
  habit('wake', '05:00'),
  habit('leave', '09:10'),
  habit('run', '06:10'),
];
const check = (habitId: string) => ({ habitId, day: MONDAY });
const skip = (habitId: string) => ({
  habitId,
  day: MONDAY,
  reason: 'tired' as const,
});
const ids = (items: { habit: Habit }[]) => items.map(({ habit: { id } }) => id);

describe('routineOf', () => {
  it('follows the clock and leaves what has no time for last', () => {
    expect(ids(routineOf(habits, [], [], MONDAY))).toEqual([
      'wake',
      'run',
      'leave',
      'read',
      'water',
    ]);
  });

  it('leaves out other weekdays, paused habits and the ones not created yet', () => {
    const others = [
      habit('tuesday', null, { weekdays: [2] }),
      habit('paused', null, { archived: true }),
      habit('new', null, { createdAt: '2026-12-29T15:00:00.000Z' }),
    ];
    expect(routineOf(others, [], [], MONDAY)).toEqual([]);
  });

  it('tells what was done and what was skipped, and done wins', () => {
    const items = routineOf(
      habits,
      [check('wake'), check('run')],
      [skip('run'), skip('leave')],
      MONDAY,
    );
    expect(items.map(({ state, reason }) => [state, reason])).toEqual([
      ['done', null],
      ['done', null],
      ['skipped', 'tired'],
      ['open', null],
      ['open', null],
    ]);
  });

  it('does not take a mark of another day', () => {
    const [item] = routineOf(
      [habits[2]!],
      [{ habitId: 'wake', day: '2026-12-27' }],
      [],
      MONDAY,
    );
    expect(item!.state).toBe('open');
  });
});

it('puts each habit in the block of its time, without empty blocks', () => {
  const blocks = (list: Habit[]) =>
    blocksOf(routineOf(list, [], [], MONDAY)).map(({ title, items }) => [
      title,
      ...ids(items),
    ]);
  expect(blocks(habits)).toEqual([
    ['Manhã', 'wake', 'run'],
    ['Durante o dia', 'leave'],
    ['Noite', 'read'],
    ['A qualquer hora', 'water'],
  ]);
  expect(
    blocks([
      habit('a', '08:59'),
      habit('b', '09:00'),
      habit('c', '18:00'),
      habit('d', '23:59'),
    ]),
  ).toEqual([
    ['Manhã', 'a'],
    ['Durante o dia', 'b'],
    ['Noite', 'c', 'd'],
  ]);
});

describe('momentOfRoutine', () => {
  const at = (time: string, done: string[] = []) => {
    const { now, next, anytime, forgotten } = momentOfRoutine(
      routineOf(habits, done.map(check), [], MONDAY),
      time,
    );
    return [now?.habit.id, next?.habit.id, ids(anytime), forgotten];
  };

  it('shows what started last, what comes next and how many were forgotten', () => {
    expect(at('04:00')).toEqual([undefined, 'wake', ['water'], 0]);
    expect(at('06:10')).toEqual(['run', 'leave', ['water'], 1]);
    expect(at('23:00')).toEqual(['read', undefined, ['water'], 3]);
  });

  it('goes back to what is still open and ends when all is marked', () => {
    expect(at('06:30', ['run'])).toEqual(['wake', 'leave', ['water'], 0]);
    expect(at('23:00', ids(routineOf(habits, [], [], MONDAY)))).toEqual([
      undefined,
      undefined,
      [],
      0,
    ]);
  });
});

it('knows a day off', () => {
  expect(isDayOff([{ day: MONDAY }], MONDAY)).toBe(true);
  expect(isDayOff([{ day: MONDAY }], '2026-12-29')).toBe(false);
});
