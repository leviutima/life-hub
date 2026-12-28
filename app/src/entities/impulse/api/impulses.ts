import { momentOf, type Day } from '@/shared/lib';
import { collection, createId, useCollection } from '@/shared/records';
import { levelOf, pointsOf, type Level } from '../model/game';
import {
  impulseDaySchema,
  impulseEntrySchema,
  impulseSchema,
  PAUSE_MINUTES,
  whenOf,
  type Impulse,
  type ImpulseEntry,
} from '../model/impulse';

const MINUTE_MS = 60_000;
const LOGGED_TIME = '20:00';

export const impulses = collection('impulse', impulseSchema);
export const impulseEntries = collection('impulse_entry', impulseEntrySchema);
export const impulseDays = collection('impulse_day', impulseDaySchema);

export const useImpulses = () => useCollection(impulses);
export const useImpulseEntries = () => useCollection(impulseEntries);
export const useImpulseDays = () => useCollection(impulseDays);

export function useImpulse(id: string | undefined): Impulse | undefined {
  return useImpulses().find((impulse) => impulse.id === id);
}

export function useImpulseEntry(id: string): ImpulseEntry | undefined {
  return useImpulseEntries().find((entry) => entry.id === id);
}

export function useLevel(): Level {
  return levelOf(pointsOf(useImpulseEntries(), useImpulseDays()));
}

export function addImpulse(title: string): string {
  const id = createId();
  impulses.put(id, {
    title,
    reason: '',
    alternatives: [],
    freeDays: [],
    cost: null,
    archived: false,
    createdAt: new Date().toISOString(),
  });
  return id;
}

export function removeImpulse(id: string): void {
  impulseEntries.write(
    impulseEntries
      .list()
      .filter(({ impulseId }) => impulseId === id)
      .map((entry) => ({ id: entry.id, data: null })),
  );
  impulses.remove(id);
}

export function startPause(impulse: Impulse): string {
  const now = Date.now();
  return addEntry(impulse, now, now + PAUSE_MINUTES * MINUTE_MS);
}

export function logEntry(impulse: Impulse, day: Day | null): string {
  const now = Date.now();
  const moment = day === null ? now : momentOf(day, LOGGED_TIME);
  return addEntry(impulse, Math.min(now, moment), null);
}

export function moveEntry(
  entry: ImpulseEntry,
  impulse: Impulse,
  moment: number,
): void {
  impulseEntries.update(
    entry.id,
    whenOf(impulse, Math.min(Date.now(), moment)),
  );
}

export function closeDay(day: Day): void {
  impulseDays.put(day, { day });
}

function addEntry(
  impulse: Impulse,
  moment: number,
  pauseUntil: number | null,
): string {
  const id = createId();
  impulseEntries.put(id, {
    ...whenOf(impulse, moment),
    impulseId: impulse.id,
    pauseUntil: pauseUntil === null ? null : new Date(pauseUntil).toISOString(),
    outcome: null,
    place: null,
    feeling: null,
  });
  return id;
}
