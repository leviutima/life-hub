import { addDays, dayOf, type Day } from '@/shared/lib/calendar';
import type { Task } from './task';

export interface Agenda {
  late: Task[];
  today: Task[];
  tomorrow: Task[];
  week: Task[];
  later: Task[];
  someday: Task[];
}

export function agendaOf(tasks: readonly Task[], today: Day): Agenda {
  const agenda: Agenda = {
    late: [],
    today: [],
    tomorrow: [],
    week: [],
    later: [],
    someday: [],
  };
  const tomorrow = addDays(today, 1);
  const weekEnd = addDays(today, 7);
  for (const task of tasks.filter(({ doneAt }) => !doneAt).sort(byMoment)) {
    const { day } = task;
    if (day === null) {
      agenda.someday.push(task);
    } else if (day < today) {
      agenda.late.push(task);
    } else if (day === today) {
      agenda.today.push(task);
    } else if (day === tomorrow) {
      agenda.tomorrow.push(task);
    } else if (day <= weekEnd) {
      agenda.week.push(task);
    } else {
      agenda.later.push(task);
    }
  }
  return agenda;
}

export function doneTasks(tasks: readonly Task[]): Task[] {
  return tasks
    .filter(({ doneAt }) => doneAt)
    .sort((a, b) => b.doneAt!.localeCompare(a.doneAt!));
}

export function doneOn(tasks: readonly Task[], day: Day): Task[] {
  return doneTasks(tasks).filter(({ doneAt }) => dayOf(doneAt!) === day);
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
