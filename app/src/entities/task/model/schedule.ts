import { addDays, weekdayOf, type Day } from '@/shared/lib/calendar';
import { dayAfter, movedTo, type Repeat } from './repeat';
import type { TaskData } from './task';

type Schedule = Pick<TaskData, 'day' | 'time' | 'reminder' | 'repeat'>;

export function withDay(schedule: Schedule, day: Day | null): Schedule {
  const { time, reminder, repeat } = schedule;
  return day === null
    ? { day: null, time: null, reminder: null, repeat: null }
    : { day, time, reminder, repeat: repeat && movedTo(repeat, day) };
}

export function withTime(
  schedule: Schedule,
  time: string | null,
  today: Day,
): Schedule {
  const { day, reminder, repeat } = schedule;
  return time === null
    ? { day, repeat, time: null, reminder: null }
    : {
        day: day ?? today,
        repeat,
        time,
        reminder: schedule.time === null ? 0 : reminder,
      };
}

export function withRepeat(
  schedule: Schedule,
  repeat: Repeat | null,
  today: Day,
): Schedule {
  const { time, reminder } = schedule;
  const day = schedule.day ?? today;
  const waits =
    repeat?.unit === 'week' && !repeat.weekdays.includes(weekdayOf(day));
  return {
    time,
    reminder,
    repeat,
    day: repeat
      ? waits
        ? dayAfter({ ...repeat, interval: 1 }, addDays(day, -1))
        : day
      : schedule.day,
  };
}
