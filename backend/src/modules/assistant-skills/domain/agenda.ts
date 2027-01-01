import type { Book, Habit, Task } from './book.js';
import { type Day, dayIn, weekdayOf } from './calendar.js';

export function openTasks(tasks: readonly Task[]): Task[] {
  return tasks.filter(({ doneAt }) => !doneAt).sort(byMoment);
}

export function openUntil(tasks: readonly Task[], day: Day): Task[] {
  return openTasks(tasks).filter(
    (task) => task.day !== null && task.day <= day,
  );
}

export function doneOn(
  tasks: readonly Task[],
  day: Day,
  timeZone: string,
): Task[] {
  return tasks.filter(
    ({ doneAt }) => doneAt && dayIn(timeZone, doneAt) === day,
  );
}

export function habitsOn(
  { habits, daysOff }: Book,
  day: Day,
  timeZone: string,
): Habit[] {
  if (daysOff.some((off) => off.day === day)) {
    return [];
  }
  return habits.filter(
    ({ archived, weekdays, createdAt }) =>
      !archived &&
      weekdays.includes(weekdayOf(day)) &&
      dayIn(timeZone, createdAt) <= day,
  );
}

export function isChecked({ checks }: Book, habitId: string, day: Day) {
  return checks.some((check) => check.habitId === habitId && check.day === day);
}

export function isSkipped(book: Book, habitId: string, day: Day) {
  return (
    !isChecked(book, habitId, day) &&
    book.skips.some((skip) => skip.habitId === habitId && skip.day === day)
  );
}

export function isPending(book: Book, habitId: string, day: Day) {
  return !isChecked(book, habitId, day) && !isSkipped(book, habitId, day);
}

function byMoment(a: Task, b: Task): number {
  return (
    compare(a.day ?? '9', b.day ?? '9') ||
    compare(a.time ?? '99', b.time ?? '99') ||
    compare(a.createdAt, b.createdAt)
  );
}

function compare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
