import { z } from 'zod';
import { addDays, dayOf, weekdayOf, type Day } from '@/shared/lib/calendar';

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

export const habitSchema = z.object({
  title: z.string().trim().min(1).max(200),
  weekdays: z.array(z.number()).min(1),
  time: z.string().nullable(),
  archived: z.boolean(),
  createdAt: z.string(),
});

export const habitCheckSchema = z.object({
  habitId: z.string(),
  day: z.string(),
});

export const SKIP_REASONS = [
  { id: 'tired', name: 'Cansaço' },
  { id: 'no_time', name: 'Sem tempo' },
  { id: 'unexpected', name: 'Imprevisto' },
  { id: 'unwilling', name: 'Não quis' },
] as const;

export type SkipReason = (typeof SKIP_REASONS)[number]['id'];

export const habitSkipSchema = z.object({
  habitId: z.string(),
  day: z.string(),
  reason: z.enum(SKIP_REASONS.map(({ id }) => id)),
});

export const dayOffSchema = z.object({ day: z.string() });

export type HabitData = z.infer<typeof habitSchema>;
export type Habit = HabitData & { id: string };
export type HabitCheck = z.infer<typeof habitCheckSchema>;
export type HabitSkip = z.infer<typeof habitSkipSchema>;
export type DayOff = z.infer<typeof dayOffSchema>;

const LONGEST_STREAK = 3650;

export function checkIdOf({ habitId, day }: HabitCheck): string {
  return `${habitId}:${day}`;
}

export function skipReasonName(reason: SkipReason): string {
  return SKIP_REASONS.find(({ id }) => id === reason)!.name;
}

export function isDue(habit: Habit, day: Day): boolean {
  return !habit.archived && habit.weekdays.includes(weekdayOf(day));
}

export function checkedDays(
  checks: readonly HabitCheck[],
  habitId: string,
): Set<Day> {
  return new Set(
    checks.filter((check) => check.habitId === habitId).map(({ day }) => day),
  );
}

export function streakOf(
  habit: Habit,
  checked: ReadonlySet<Day>,
  daysOff: ReadonlySet<Day>,
  today: Day,
): number {
  let streak = 0;
  let day = today;
  for (let index = 0; index < LONGEST_STREAK; index += 1) {
    if (checked.has(day)) {
      streak += 1;
    } else if (
      habit.weekdays.includes(weekdayOf(day)) &&
      !daysOff.has(day) &&
      day !== today
    ) {
      break;
    }
    day = addDays(day, -1);
  }
  return streak;
}

export interface HabitDay {
  day: Day;
  state: 'done' | 'missed' | 'open' | 'off';
}

export function lastDays(
  habit: Habit,
  checked: ReadonlySet<Day>,
  daysOff: ReadonlySet<Day>,
  today: Day,
  amount: number,
): HabitDay[] {
  const start = dayOf(habit.createdAt);
  return Array.from({ length: amount }, (_, index) => {
    const day = addDays(today, index - amount + 1);
    if (checked.has(day)) {
      return { day, state: 'done' };
    }
    if (
      day < start ||
      daysOff.has(day) ||
      !habit.weekdays.includes(weekdayOf(day))
    ) {
      return { day, state: 'off' };
    }
    return { day, state: day === today ? 'open' : 'missed' };
  });
}
