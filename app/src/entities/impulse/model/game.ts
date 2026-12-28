import { addDays, dayOf, type Day } from '@/shared/lib/calendar';
import {
  isRelapse,
  isWin,
  relapseDays,
  type ImpulseDay,
  type ImpulseEntryData,
} from './impulse';

export const WIN_POINTS = 10;
export const CLOSED_DAY_POINTS = 5;
export const RELAPSE_POINTS = 2;
export const COUNTED_PER_DAY = 5;
export const LEVEL_STEP = 50;

const CLEAN_WEEK_DAYS = 7;

export function pointsOf(
  entries: readonly ImpulseEntryData[],
  closed: readonly ImpulseDay[],
): number {
  const relapsed = relapseDays(entries);
  const kept = closed.filter(({ day }) => !relapsed.has(day)).length;
  return (
    countedOf(entries.filter(isWin)) * WIN_POINTS +
    countedOf(entries.filter(isRelapse)) * RELAPSE_POINTS +
    kept * CLOSED_DAY_POINTS
  );
}

export interface Level {
  level: number;
  points: number;
  needed: number;
}

export function levelOf(total: number): Level {
  let level = 1;
  let points = total;
  while (points >= level * LEVEL_STEP) {
    points -= level * LEVEL_STEP;
    level += 1;
  }
  return { level, points, needed: level * LEVEL_STEP };
}

export interface Medal {
  id: string;
  title: string;
  detail: string;
  earned: boolean;
}

export function medalsOf(
  entries: readonly ImpulseEntryData[],
  closed: readonly ImpulseDay[],
): Medal[] {
  const wins = entries.filter(isWin);
  const firstRelapse = entries
    .filter(isRelapse)
    .map(({ at }) => at)
    .sort()
    .at(0);
  const amount = (target: number, title: string): Medal => ({
    id: `wins-${target}`,
    title,
    detail:
      target === 1
        ? 'Vencer uma vontade'
        : `${Math.min(wins.length, target)} de ${target} vontades vencidas`,
    earned: wins.length >= target,
  });
  return [
    amount(1, 'Primeira vitória'),
    {
      id: 'comeback',
      title: 'Voltei',
      detail: 'Vencer uma vontade depois de uma recaída',
      earned:
        firstRelapse !== undefined && wins.some(({ at }) => at > firstRelapse),
    },
    {
      id: 'clean-week',
      title: 'Semana firme',
      detail: '7 dias seguidos confirmados dentro das regras',
      earned: hasCleanWeek(entries, closed),
    },
    amount(10, 'Dez vezes não'),
    amount(50, 'Cinquenta vezes não'),
    amount(100, 'Cem vezes não'),
  ];
}

function hasCleanWeek(
  entries: readonly ImpulseEntryData[],
  closed: readonly ImpulseDay[],
): boolean {
  const relapsed = relapseDays(entries);
  const kept = new Set(
    closed.map(({ day }) => day).filter((day) => !relapsed.has(day)),
  );
  return [...kept].some((day) =>
    Array.from({ length: CLEAN_WEEK_DAYS }, (_, index) =>
      addDays(day, -index),
    ).every((other) => kept.has(other)),
  );
}

function countedOf(entries: readonly ImpulseEntryData[]): number {
  const amounts = new Map<Day, number>();
  for (const { at } of entries) {
    const day = dayOf(at);
    amounts.set(day, (amounts.get(day) ?? 0) + 1);
  }
  return [...amounts.values()].reduce(
    (sum, amount) => sum + Math.min(amount, COUNTED_PER_DAY),
    0,
  );
}
