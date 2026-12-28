import { describe, expect, it } from 'vitest';
import { addDays, momentOf, type Day } from '@/shared/lib/calendar';
import { levelOf, medalsOf, pointsOf } from './game';
import type { ImpulseEntryData, Outcome } from './impulse';

const entry = (
  day: Day,
  outcome: Outcome | null,
  changes: Partial<ImpulseEntryData> = {},
): ImpulseEntryData => ({
  impulseId: 'i',
  at: new Date(momentOf(day, '12:00')).toISOString(),
  pauseUntil: null,
  outcome,
  free: false,
  place: null,
  feeling: null,
  ...changes,
});
const times = (amount: number, make: () => ImpulseEntryData) =>
  Array.from({ length: amount }, make);
const closed = (from: Day, amount: number) =>
  Array.from({ length: amount }, (_, index) => ({ day: addDays(from, index) }));

describe('pointsOf', () => {
  it('rewards winning, being honest and closing the day', () => {
    expect(pointsOf([entry('2026-12-26', 'resisted')], [])).toBe(10);
    expect(pointsOf([entry('2026-12-26', 'gave_in')], [])).toBe(2);
    expect(pointsOf([], closed('2026-12-26', 1))).toBe(5);
    expect(pointsOf([entry('2026-12-26', null)], [])).toBe(0);
  });

  it('counts at most 5 of each kind a day', () => {
    const wins = times(8, () => entry('2026-12-26', 'resisted'));
    const relapses = times(8, () => entry('2026-12-26', 'gave_in'));
    expect(pointsOf(wins, [])).toBe(50);
    expect(pointsOf([...wins, entry('2026-12-27', 'resisted')], [])).toBe(60);
    expect(pointsOf(relapses, [])).toBe(10);
  });

  it('does not pay for a closed day that had a relapse', () => {
    const relapse = entry('2026-12-26', 'gave_in');
    expect(pointsOf([relapse], closed('2026-12-26', 1))).toBe(2);
  });

  it('gives nothing and takes nothing for giving in on a free day', () => {
    const free = entry('2026-12-26', 'gave_in', { free: true });
    expect(pointsOf([free], closed('2026-12-26', 1))).toBe(5);
  });
});

it('asks for more points at each level', () => {
  expect(levelOf(0)).toEqual({ level: 1, points: 0, needed: 50 });
  expect(levelOf(49)).toEqual({ level: 1, points: 49, needed: 50 });
  expect(levelOf(50)).toEqual({ level: 2, points: 0, needed: 100 });
  expect(levelOf(500)).toEqual({ level: 5, points: 0, needed: 250 });
});

describe('medalsOf', () => {
  const earned = (...sources: Parameters<typeof medalsOf>) =>
    medalsOf(...sources)
      .filter((medal) => medal.earned)
      .map(({ id }) => id);

  it('starts with none', () => {
    expect(earned([], [])).toEqual([]);
  });

  it('counts the wins', () => {
    const wins = times(10, () => entry('2026-12-26', 'resisted'));
    expect(earned(wins, [])).toEqual(['wins-1', 'wins-10']);
  });

  it('honors who comes back after a relapse', () => {
    const before = entry('2026-12-20', 'resisted');
    const relapse = entry('2026-12-21', 'gave_in');
    expect(earned([before, relapse], [])).toEqual(['wins-1']);
    expect(
      earned([before, relapse, entry('2026-12-22', 'resisted')], []),
    ).toContain('comeback');
  });

  it('needs 7 kept days in a row for the clean week', () => {
    const week = closed('2026-12-20', 7);
    expect(earned([], week)).toEqual(['clean-week']);
    expect(earned([], closed('2026-12-20', 6))).toEqual([]);
    expect(earned([entry('2026-12-23', 'gave_in')], week)).toEqual([]);
  });
});
