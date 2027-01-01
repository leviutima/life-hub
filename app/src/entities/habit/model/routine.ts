import { dayOf, type Day } from '@/shared/lib/calendar';
import {
  checkIdOf,
  isDue,
  type DayOff,
  type Habit,
  type HabitCheck,
  type HabitSkip,
  type SkipReason,
} from './habit';

export interface RoutineItem {
  habit: Habit;
  state: 'open' | 'done' | 'skipped';
  reason: SkipReason | null;
}

export interface RoutineBlock {
  title: string;
  items: RoutineItem[];
}

export interface RoutineMoment {
  now: RoutineItem | null;
  next: RoutineItem | null;
  anytime: RoutineItem[];
  forgotten: number;
}

const BLOCKS = [
  { title: 'Manhã', until: '09:00' },
  { title: 'Durante o dia', until: '18:00' },
  { title: 'Noite', until: '24:00' },
];
const ANYTIME = 'A qualquer hora';
const LAST = '99:99';

export function isDayOff(daysOff: readonly DayOff[], day: Day): boolean {
  return daysOff.some((off) => off.day === day);
}

export function routineOf(
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  skips: readonly HabitSkip[],
  day: Day,
): RoutineItem[] {
  const checked = new Set(checks.map(checkIdOf));
  const skipped = new Map(skips.map((skip) => [checkIdOf(skip), skip.reason]));
  return habits
    .filter((habit) => isDue(habit, day) && dayOf(habit.createdAt) <= day)
    .sort(byTime)
    .map((habit) => {
      const id = checkIdOf({ habitId: habit.id, day });
      if (checked.has(id)) {
        return { habit, state: 'done', reason: null };
      }
      const reason = skipped.get(id) ?? null;
      return { habit, state: reason ? 'skipped' : 'open', reason };
    });
}

export function blocksOf(items: readonly RoutineItem[]): RoutineBlock[] {
  const titleOf = ({ habit: { time } }: RoutineItem) =>
    time === null ? ANYTIME : BLOCKS.find(({ until }) => time < until)!.title;
  return [...BLOCKS.map(({ title }) => title), ANYTIME]
    .map((title) => ({
      title,
      items: items.filter((item) => titleOf(item) === title),
    }))
    .filter((block) => block.items.length > 0);
}

export function momentOfRoutine(
  items: readonly RoutineItem[],
  time: string,
): RoutineMoment {
  const open = items.filter(({ state }) => state === 'open');
  const timed = open.filter(({ habit }) => habit.time !== null);
  const started = timed.filter(({ habit }) => habit.time! <= time);
  return {
    now: started.at(-1) ?? null,
    next: timed.find(({ habit }) => habit.time! > time) ?? null,
    anytime: open.filter(({ habit }) => habit.time === null),
    forgotten: Math.max(0, started.length - 1),
  };
}

function byTime(a: Habit, b: Habit): number {
  return (
    (a.time ?? LAST).localeCompare(b.time ?? LAST) ||
    a.createdAt.localeCompare(b.createdAt)
  );
}
