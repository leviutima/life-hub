import type { Day } from '@/shared/lib';
import { collection, createId, useCollection } from '@/shared/records';
import {
  checkIdOf,
  dayOffSchema,
  EVERY_DAY,
  habitCheckSchema,
  habitSchema,
  habitSkipSchema,
  type Habit,
  type HabitData,
  type SkipReason,
} from '../model/habit';

export const habits = collection('habit', habitSchema);
export const habitChecks = collection('habit_check', habitCheckSchema);
export const habitSkips = collection('habit_skip', habitSkipSchema);
export const daysOff = collection('day_off', dayOffSchema);

export const useHabits = () => useCollection(habits);
export const useHabitChecks = () => useCollection(habitChecks);
export const useHabitSkips = () => useCollection(habitSkips);
export const useDaysOff = () => useCollection(daysOff);

export function useHabit(id: string): Habit | undefined {
  return useHabits().find((habit) => habit.id === id);
}

export function addHabit(title: string, changes?: Partial<HabitData>): string {
  const id = createId();
  habits.put(id, {
    title,
    weekdays: EVERY_DAY,
    time: null,
    archived: false,
    createdAt: new Date().toISOString(),
    ...changes,
  });
  return id;
}

export function toggleHabit(habitId: string, day: Day): void {
  const check = { habitId, day };
  const id = checkIdOf(check);
  if (habitChecks.find(id)) {
    habitChecks.remove(id);
  } else {
    unskipHabit(habitId, day);
    habitChecks.put(id, check);
  }
}

export function skipHabit(habitId: string, day: Day, reason: SkipReason): void {
  const id = checkIdOf({ habitId, day });
  if (habitChecks.find(id)) {
    habitChecks.remove(id);
  }
  habitSkips.put(id, { habitId, day, reason });
}

export function unskipHabit(habitId: string, day: Day): void {
  const id = checkIdOf({ habitId, day });
  if (habitSkips.find(id)) {
    habitSkips.remove(id);
  }
}

export function setDayOff(day: Day, off: boolean): void {
  if (off) {
    daysOff.put(day, { day });
  } else if (daysOff.find(day)) {
    daysOff.remove(day);
  }
}

export function removeHabit(id: string): void {
  for (const marks of [habitChecks, habitSkips]) {
    marks.write(
      marks
        .list()
        .filter(({ habitId }) => habitId === id)
        .map((mark) => ({ id: mark.id, data: null })),
    );
  }
  habits.remove(id);
}
