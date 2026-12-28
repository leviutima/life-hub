import { expect, it } from 'vitest';
import { momentOf, type Day } from '@/shared/lib/calendar';
import { challengeOf, weekStartOf } from './challenge';
import type { ImpulseEntryData, Outcome } from './impulse';

const LAST = '2026-12-21';
const START = '2026-12-28';
const entry = (day: Day, outcome: Outcome): ImpulseEntryData => ({
  impulseId: 'i',
  at: new Date(momentOf(day, '12:00')).toISOString(),
  pauseUntil: null,
  outcome,
  free: false,
  place: null,
  feeling: null,
});

it('starts the week on Monday', () => {
  expect(weekStartOf('2026-12-28')).toBe('2026-12-28');
  expect(weekStartOf('2027-01-03')).toBe('2026-12-28');
});

it('starts with 3 wins when there is nothing to compare with', () => {
  const wins = [1, 2, 3].map(() => entry(START, 'resisted'));
  expect(challengeOf([], [], START, START)).toMatchObject({
    kind: 'wins',
    target: 3,
    current: 0,
    state: 'open',
  });
  expect(challengeOf(wins, [], START, START).state).toBe('done');
  expect(challengeOf([], [], START, '2027-01-04').state).toBe('missed');
});

it('asks for one relapse less than the week before', () => {
  const before = [1, 2, 3].map(() => entry(LAST, 'gave_in'));
  const now = entry(START, 'gave_in');
  const challenge = (amount: number, today: Day) =>
    challengeOf(
      [...before, ...Array.from({ length: amount }, () => now)],
      [],
      START,
      today,
    );
  expect(challenge(2, START)).toEqual({
    kind: 'relapses',
    target: 2,
    current: 2,
    state: 'open',
  });
  expect(challenge(2, '2027-01-04').state).toBe('done');
  expect(challenge(3, START).state).toBe('missed');
});

it('never asks for less than zero', () => {
  const closed = [{ day: LAST }];
  expect(challengeOf([], closed, START, START)).toMatchObject({
    kind: 'relapses',
    target: 0,
  });
});
