import { expect, it } from 'vitest';
import { momentOf, type Day } from '@/shared/lib/calendar';
import type { Impulse, ImpulseEntryData } from './impulse';
import { patternsOf, relapsesByWeek, savingsOf } from './patterns';

const entry = (
  day: Day,
  time: string,
  changes: Partial<ImpulseEntryData> = {},
): ImpulseEntryData => ({
  impulseId: 'i',
  at: new Date(momentOf(day, time)).toISOString(),
  pauseUntil: null,
  outcome: 'gave_in',
  free: false,
  place: null,
  feeling: null,
  ...changes,
});

it('waits for 5 entries before pointing at a pattern', () => {
  const night = entry('2026-12-26', '23:00', { place: 'home' });
  expect(patternsOf([night, night, night, night])).toEqual([]);
  expect(
    patternsOf([night, night, night, entry('2026-12-26', '09:00'), night]),
  ).toEqual([
    { label: 'Horário', value: 'À noite', count: 4, total: 5 },
    { label: 'Onde', value: 'Em casa', count: 4, total: 4 },
  ]);
});

it('estimates the savings only from the wins', () => {
  const impulse = { cost: 40 } as Impulse;
  const win = entry('2026-12-26', '12:00', { outcome: 'resisted' });
  const loss = entry('2026-12-26', '12:00');
  expect(savingsOf(impulse, [win, win, loss])).toBe(80);
  expect(savingsOf({ ...impulse, cost: null }, [win])).toBe(0);
});

it('counts the relapses of each week, the newest first', () => {
  const entries = [
    entry('2026-12-28', '12:00'),
    entry('2026-12-27', '12:00'),
    entry('2026-12-21', '12:00'),
    entry('2026-12-20', '12:00', { free: true }),
  ];
  expect(relapsesByWeek(entries, '2026-12-28', 3)).toEqual([1, 2, 0]);
});
