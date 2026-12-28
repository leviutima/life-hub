import { z } from 'zod';
import { addDays, dayOf, weekdayOf, type Day } from '@/shared/lib/calendar';

export const PAUSE_MINUTES = 10;
export const MAX_ALTERNATIVES = 12;
export const DAYS_TO_CLOSE = 3;

export const impulseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  reason: z.string().max(2000),
  alternatives: z.array(z.string()).max(MAX_ALTERNATIVES),
  freeDays: z.array(z.number()),
  cost: z.number().min(0).max(1e6).nullable(),
  archived: z.boolean(),
  createdAt: z.string(),
});

export const impulseEntrySchema = z.object({
  impulseId: z.string(),
  at: z.string(),
  pauseUntil: z.string().nullable(),
  outcome: z.enum(['resisted', 'gave_in']).nullable(),
  free: z.boolean(),
  place: z.string().nullable(),
  feeling: z.string().nullable(),
});

export const impulseDaySchema = z.object({ day: z.string() });

export type ImpulseData = z.infer<typeof impulseSchema>;
export type Impulse = ImpulseData & { id: string };
export type ImpulseEntryData = z.infer<typeof impulseEntrySchema>;
export type ImpulseEntry = ImpulseEntryData & { id: string };
export type ImpulseDay = z.infer<typeof impulseDaySchema>;
export type Outcome = NonNullable<ImpulseEntryData['outcome']>;

export function isFreeOn({ freeDays }: ImpulseData, day: Day): boolean {
  return freeDays.includes(weekdayOf(day));
}

export function isWin({ outcome }: ImpulseEntryData): boolean {
  return outcome === 'resisted';
}

export function isRelapse({ outcome, free }: ImpulseEntryData): boolean {
  return outcome === 'gave_in' && !free;
}

export function whenOf(
  impulse: ImpulseData,
  moment: number,
): Pick<ImpulseEntryData, 'at' | 'free'> {
  return {
    at: new Date(moment).toISOString(),
    free: isFreeOn(impulse, dayOf(moment)),
  };
}

export function isPausing(entry: ImpulseEntryData, now: number): boolean {
  return (
    entry.outcome === null &&
    entry.pauseUntil !== null &&
    Date.parse(entry.pauseUntil) > now
  );
}

export function waitingEntry(
  entries: readonly ImpulseEntry[],
): ImpulseEntry | undefined {
  return entries
    .filter(({ outcome }) => outcome === null)
    .sort(newestFirst)
    .at(0);
}

export function newestFirst(a: ImpulseEntryData, b: ImpulseEntryData): number {
  return b.at.localeCompare(a.at);
}

export function relapseDays(entries: readonly ImpulseEntryData[]): Set<Day> {
  return new Set(entries.filter(isRelapse).map(({ at }) => dayOf(at)));
}

export function dayToClose(
  impulses: readonly ImpulseData[],
  entries: readonly ImpulseEntryData[],
  closed: readonly ImpulseDay[],
  today: Day,
): Day | null {
  const answered = relapseDays(entries);
  closed.forEach(({ day }) => answered.add(day));
  const active = impulses.filter(({ archived }) => !archived);
  for (let distance = DAYS_TO_CLOSE; distance > 0; distance -= 1) {
    const day = addDays(today, -distance);
    const existed = active.some(({ createdAt }) => dayOf(createdAt) <= day);
    if (existed && !answered.has(day)) {
      return day;
    }
  }
  return null;
}
