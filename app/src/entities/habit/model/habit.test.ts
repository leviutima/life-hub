import { expect, it } from 'vitest';
import {
  checkedDays,
  EVERY_DAY,
  isDue,
  lastDays,
  streakOf,
  type Habit,
} from './habit';

const TODAY = '2026-12-26';
const NONE = new Set<string>();
const habit = (changes: Partial<Habit> = {}): Habit => ({
  id: 'h',
  title: 'Ler',
  weekdays: EVERY_DAY,
  time: null,
  archived: false,
  createdAt: '2026-12-01T15:00:00.000Z',
  ...changes,
});

it('is due only on its days and while active', () => {
  expect(isDue(habit({ weekdays: [6] }), TODAY)).toBe(true);
  expect(isDue(habit({ weekdays: [1] }), TODAY)).toBe(false);
  expect(isDue(habit({ archived: true }), TODAY)).toBe(false);
});

it('counts the streak without charging for today yet', () => {
  const until = new Set(['2026-12-25', '2026-12-24', '2026-12-22']);
  expect(streakOf(habit(), until, NONE, TODAY)).toBe(2);
  expect(streakOf(habit(), new Set([...until, TODAY]), NONE, TODAY)).toBe(3);
  expect(streakOf(habit(), new Set(), NONE, TODAY)).toBe(0);
});

it('does not break the streak on other weekdays', () => {
  const mondays = habit({ weekdays: [1] });
  const checked = new Set(['2026-12-21', '2026-12-14']);
  expect(streakOf(mondays, checked, NONE, TODAY)).toBe(2);
});

it('does not break the streak or blame on a day off', () => {
  const checked = new Set(['2026-12-25', '2026-12-23']);
  const daysOff = new Set(['2026-12-24']);
  expect(streakOf(habit(), checked, daysOff, TODAY)).toBe(2);
  expect(
    lastDays(habit(), checked, daysOff, TODAY, 4).map(({ state }) => state),
  ).toEqual(['done', 'off', 'done', 'open']);
});

it('shows the last days, without blaming the days before it existed', () => {
  const recent = habit({ createdAt: '2026-12-24T15:00:00.000Z' });
  const checked = checkedDays(
    [
      { habitId: 'h', day: '2026-12-25' },
      { habitId: 'other', day: '2026-12-24' },
    ],
    'h',
  );
  expect(
    lastDays(recent, checked, NONE, TODAY, 4).map(({ state }) => state),
  ).toEqual(['off', 'missed', 'done', 'open']);
});
