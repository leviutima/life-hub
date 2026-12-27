import type { Day } from '@/shared/lib';
import { collection, createId, useCollection } from '@/shared/records';
import {
  checkIdOf,
  EVERY_DAY,
  habitCheckSchema,
  habitSchema,
  type Habit,
  type HabitData,
} from '../model/habit';

export const habits = collection('habit', habitSchema);
export const habitChecks = collection('habit_check', habitCheckSchema);

export const useHabits = () => useCollection(habits);
export const useHabitChecks = () => useCollection(habitChecks);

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
    habitChecks.put(id, check);
  }
}

export function removeHabit(id: string): void {
  habitChecks.write(
    habitChecks
      .list()
      .filter(({ habitId }) => habitId === id)
      .map((check) => ({ id: check.id, data: null })),
  );
  habits.remove(id);
}
