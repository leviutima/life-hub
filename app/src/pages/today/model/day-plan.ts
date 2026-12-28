import type { Habit } from '@/entities/habit/model/habit';
import { isDue } from '@/entities/habit/model/habit';
import { agendaOf, doneOn } from '@/entities/task/model/agenda';
import type { Task } from '@/entities/task/model/task';
import { addDays, dayOf, weekdayOf, type Day } from '@/shared/lib/calendar';

export interface WeekDay {
  day: Day;
  busy: boolean;
}

export function weekAround(today: Day, tasks: readonly Task[]): WeekDay[] {
  const sunday = addDays(today, -weekdayOf(today));
  const busy = new Set(
    tasks.filter(({ doneAt }) => !doneAt).map(({ day }) => day),
  );
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(sunday, index);
    return { day, busy: busy.has(day) };
  });
}

export function tasksOn(tasks: readonly Task[], day: Day, today: Day): Task[] {
  const agenda = agendaOf(tasks, day);
  return [
    ...(day === today ? agenda.late : []),
    ...agenda.today,
    ...doneOn(tasks, day),
  ];
}

export function habitsOn(habits: readonly Habit[], day: Day): Habit[] {
  return habits.filter(
    (habit) => isDue(habit, day) && dayOf(habit.createdAt) <= day,
  );
}
