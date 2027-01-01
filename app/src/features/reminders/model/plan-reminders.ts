import {
  checkedDays,
  isDue,
  type DayOff,
  type Habit,
  type HabitCheck,
  type HabitSkip,
} from '@/entities/habit/model/habit';
import type { ImpulseEntry } from '@/entities/impulse/model/impulse';
import { dayAfter } from '@/entities/task/model/repeat';
import type { Task } from '@/entities/task/model/task';
import {
  addDays,
  dayOf,
  formatDay,
  momentOf,
  type Day,
} from '@/shared/lib/calendar';

export const REMINDER_DAYS = 14;
export const MAX_REMINDERS = 100;

const MINUTE_MS = 60_000;
const MAX_STEPS = 5000;

export interface Reminder {
  id: string;
  title: string;
  body: string;
  at: number;
  url: `/task/${string}` | `/urge/${string}` | '/';
}

export interface ReminderSources {
  tasks: readonly Task[];
  habits: readonly Habit[];
  checks: readonly HabitCheck[];
  skips: readonly HabitSkip[];
  daysOff: readonly DayOff[];
  entries: readonly ImpulseEntry[];
}

export function planReminders(
  { tasks, habits, checks, skips, daysOff, entries }: ReminderSources,
  now: number,
): Reminder[] {
  const marks = [...checks, ...skips];
  const off = new Set(daysOff.map(({ day }) => day));
  const limit = momentOf(addDays(dayOf(now), REMINDER_DAYS), '23:59');
  return [
    ...tasks.flatMap((task) => taskReminders(task, limit)),
    ...habits.flatMap((habit) => habitReminders(habit, marks, off, dayOf(now))),
    ...entries.flatMap(pauseReminders),
  ]
    .filter(({ at }) => at > now && at <= limit)
    .sort((a, b) => a.at - b.at)
    .slice(0, MAX_REMINDERS);
}

export interface ScheduledReminder {
  id: string;
  title: string | null;
  body: string | null;
}

export function compareReminders(
  planned: readonly Reminder[],
  scheduled: readonly ScheduledReminder[],
): { cancel: string[]; schedule: Reminder[] } {
  const wanted = new Map(planned.map((reminder) => [reminder.id, reminder]));
  const kept = new Set<string>();
  const cancel: string[] = [];
  for (const { id, title, body } of scheduled) {
    const reminder = wanted.get(id);
    if (reminder?.title === title && reminder.body === body) {
      kept.add(id);
    } else {
      cancel.push(id);
    }
  }
  return { cancel, schedule: planned.filter(({ id }) => !kept.has(id)) };
}

function taskReminders(task: Task, limit: number): Reminder[] {
  const { id, title, time, reminder, repeat } = task;
  if (task.doneAt || task.day === null || time === null || reminder === null) {
    return [];
  }
  const reminders: Reminder[] = [];
  let day: Day = task.day;
  for (let step = 0; step < MAX_STEPS; step += 1) {
    const at = momentOf(day, time) - reminder * MINUTE_MS;
    if (at > limit) {
      break;
    }
    reminders.push({
      id: `task:${id}:${at}`,
      title,
      body: `${formatDay(day, dayOf(at))} às ${time}`,
      at,
      url: `/task/${id}`,
    });
    if (!repeat) {
      break;
    }
    day = dayAfter(repeat, day);
  }
  return reminders;
}

function pauseReminders({ id, outcome, pauseUntil }: ImpulseEntry): Reminder[] {
  if (outcome !== null || pauseUntil === null) {
    return [];
  }
  return [
    {
      id: `urge:${id}`,
      title: 'Como foi?',
      body: 'Toque para contar.',
      at: Date.parse(pauseUntil),
      url: `/urge/${id}`,
    },
  ];
}

function habitReminders(
  habit: Habit,
  marks: readonly HabitCheck[],
  off: ReadonlySet<Day>,
  today: Day,
): Reminder[] {
  const { id, title, time } = habit;
  if (time === null) {
    return [];
  }
  const marked = checkedDays(marks, id);
  return Array.from({ length: REMINDER_DAYS + 1 }, (_, index) =>
    addDays(today, index),
  )
    .filter((day) => isDue(habit, day) && !marked.has(day) && !off.has(day))
    .map((day) => {
      const at = momentOf(day, time);
      return {
        id: `habit:${id}:${at}`,
        title,
        body: 'Hábito de hoje',
        at,
        url: '/',
      };
    });
}
