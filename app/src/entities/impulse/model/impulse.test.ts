import { describe, expect, it } from 'vitest';
import { momentOf } from '@/shared/lib/calendar';
import {
  dayToClose,
  isPausing,
  isRelapse,
  waitingEntry,
  whenOf,
  type Impulse,
  type ImpulseEntry,
} from './impulse';

const TODAY = '2026-12-28';
const moment = (day: string, time = '12:00') =>
  new Date(momentOf(day, time)).toISOString();
const impulse = (changes: Partial<Impulse> = {}): Impulse => ({
  id: 'i',
  title: 'Compras',
  reason: '',
  alternatives: [],
  freeDays: [6],
  cost: null,
  archived: false,
  createdAt: moment('2026-12-01'),
  ...changes,
});
const entry = (changes: Partial<ImpulseEntry> = {}): ImpulseEntry => ({
  id: 'e',
  impulseId: 'i',
  at: moment(TODAY),
  pauseUntil: null,
  outcome: 'gave_in',
  free: false,
  place: null,
  feeling: null,
  ...changes,
});

it('keeps in the entry whether that day was free', () => {
  const saturday = whenOf(impulse(), momentOf('2026-12-26', '21:00'));
  const sunday = whenOf(impulse(), momentOf('2026-12-27', '21:00'));
  expect([saturday.free, sunday.free]).toEqual([true, false]);
  expect(isRelapse(entry(saturday))).toBe(false);
  expect(isRelapse(entry(sunday))).toBe(true);
});

it('pauses until the end or until there is an answer', () => {
  const until = momentOf(TODAY, '12:10');
  const pause = entry({
    outcome: null,
    pauseUntil: new Date(until).toISOString(),
  });
  expect(isPausing(pause, until - 1)).toBe(true);
  expect(isPausing(pause, until)).toBe(false);
  expect(isPausing({ ...pause, outcome: 'resisted' }, until - 1)).toBe(false);
});

it('finds the newest entry waiting for an answer', () => {
  const old = entry({ id: 'old', outcome: null, at: moment('2026-12-20') });
  const recent = entry({ id: 'new', outcome: null });
  expect(waitingEntry([old, recent, entry()])?.id).toBe('new');
  expect(waitingEntry([entry()])).toBeUndefined();
});

describe('dayToClose', () => {
  it('asks about the oldest of the last 3 days', () => {
    expect(dayToClose([impulse()], [], [], TODAY)).toBe('2026-12-25');
    expect(dayToClose([impulse()], [], [{ day: '2026-12-25' }], TODAY)).toBe(
      '2026-12-26',
    );
  });

  it('does not ask about today or days already told', () => {
    const closed = [{ day: '2026-12-25' }, { day: '2026-12-26' }];
    const relapse = entry({ at: moment('2026-12-27') });
    expect(dayToClose([impulse()], [relapse], closed, TODAY)).toBeNull();
  });

  it('does not ask about days before the first active impulse', () => {
    const recent = impulse({ createdAt: moment('2026-12-27') });
    expect(dayToClose([recent], [], [], TODAY)).toBe('2026-12-27');
    expect(dayToClose([impulse({ archived: true })], [], [], TODAY)).toBeNull();
    expect(dayToClose([], [], [], TODAY)).toBeNull();
  });
});
