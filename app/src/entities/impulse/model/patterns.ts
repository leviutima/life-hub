import type { Day } from '@/shared/lib/calendar';
import { addDays } from '@/shared/lib/calendar';
import { weekOf, weekStartOf } from './challenge';
import {
  isRelapse,
  isWin,
  type ImpulseData,
  type ImpulseEntryData,
} from './impulse';
import { feelingName, placeName } from './options';

export const ENTRIES_FOR_PATTERNS = 5;

const PERIODS = ['De madrugada', 'De manhã', 'À tarde', 'À noite'];
const PERIOD_HOURS = 6;

export interface Pattern {
  label: string;
  value: string;
  count: number;
  total: number;
}

export function patternsOf(entries: readonly ImpulseEntryData[]): Pattern[] {
  if (entries.length < ENTRIES_FOR_PATTERNS) {
    return [];
  }
  return [
    mostCommon('Horário', entries.map(periodOf)),
    mostCommon(
      'Onde',
      entries.map(({ place }) => placeName(place)),
    ),
    mostCommon(
      'Sentindo',
      entries.map(({ feeling }) => feelingName(feeling)),
    ),
  ].flatMap((pattern) => pattern ?? []);
}

export function savingsOf(
  { cost }: ImpulseData,
  entries: readonly ImpulseEntryData[],
): number {
  return entries.filter(isWin).length * (cost ?? 0);
}

export function relapsesByWeek(
  entries: readonly ImpulseEntryData[],
  today: Day,
  weeks: number,
): number[] {
  const start = weekStartOf(today);
  return Array.from(
    { length: weeks },
    (_, index) =>
      weekOf(entries, addDays(start, -7 * index)).filter(isRelapse).length,
  );
}

function periodOf({ at }: ImpulseEntryData): string {
  return PERIODS[Math.floor(new Date(at).getHours() / PERIOD_HOURS)]!;
}

function mostCommon(
  label: string,
  answers: readonly (string | null)[],
): Pattern | null {
  const given = answers.filter((answer) => answer !== null);
  const counts = new Map<string, number>();
  given.forEach((answer) => counts.set(answer, (counts.get(answer) ?? 0) + 1));
  const [top] = [...counts].sort(([, a], [, b]) => b - a);
  return top
    ? { label, value: top[0], count: top[1], total: given.length }
    : null;
}
