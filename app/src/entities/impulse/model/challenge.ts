import { addDays, dayOf, weekdayOf, type Day } from '@/shared/lib/calendar';
import {
  isRelapse,
  isWin,
  type ImpulseDay,
  type ImpulseEntryData,
} from './impulse';

export const FIRST_WINS = 3;

const WEEK_DAYS = 7;

export interface Challenge {
  kind: 'wins' | 'relapses';
  target: number;
  current: number;
  state: 'open' | 'done' | 'missed';
}

export function weekStartOf(day: Day): Day {
  return addDays(day, -((weekdayOf(day) + 6) % WEEK_DAYS));
}

export function weekOf<T extends ImpulseEntryData>(
  entries: readonly T[],
  start: Day,
): T[] {
  const end = addDays(start, WEEK_DAYS);
  return entries.filter(({ at }) => {
    const day = dayOf(at);
    return day >= start && day < end;
  });
}

export function challengeOf(
  entries: readonly ImpulseEntryData[],
  closed: readonly ImpulseDay[],
  start: Day,
  today: Day,
): Challenge {
  const ended = today >= addDays(start, WEEK_DAYS);
  const before = addDays(start, -WEEK_DAYS);
  const week = weekOf(entries, start);
  if (!isActiveWeek(entries, closed, before)) {
    const current = week.filter(isWin).length;
    return {
      kind: 'wins',
      target: FIRST_WINS,
      current,
      state: current >= FIRST_WINS ? 'done' : ended ? 'missed' : 'open',
    };
  }
  const relapsesBefore = weekOf(entries, before).filter(isRelapse).length;
  const target = Math.max(0, relapsesBefore - 1);
  const current = week.filter(isRelapse).length;
  return {
    kind: 'relapses',
    target,
    current,
    state: current > target ? 'missed' : ended ? 'done' : 'open',
  };
}

export function isActiveWeek(
  entries: readonly ImpulseEntryData[],
  closed: readonly ImpulseDay[],
  start: Day,
): boolean {
  const end = addDays(start, WEEK_DAYS);
  return (
    weekOf(entries, start).some(({ outcome }) => outcome !== null) ||
    closed.some(({ day }) => day >= start && day < end)
  );
}
