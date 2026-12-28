import type { TaskData } from './book.js';
import {
  addDays,
  addMonths,
  type Day,
  monthDayOf,
  weekdayOf,
} from './calendar.js';

type Repeat = NonNullable<TaskData['repeat']>;

const mondayFirst = (weekday: number) => (weekday + 6) % 7;

export function advance(repeat: Repeat, day: Day, today: Day): Day {
  let next = dayAfter(repeat, day);
  while (next <= today) {
    next = dayAfter(repeat, next);
  }
  return next;
}

function dayAfter(repeat: Repeat, day: Day): Day {
  const { unit, interval } = repeat;
  switch (unit) {
    case 'day':
      return addDays(day, interval);
    case 'week':
      return weekdayAfter(repeat, day);
    case 'month':
    case 'year':
      return addMonths(
        day,
        unit === 'year' ? interval * 12 : interval,
        repeat.monthDay ?? monthDayOf(day),
      );
  }
}

function weekdayAfter({ interval, weekdays }: Repeat, day: Day): Day {
  const position = mondayFirst(weekdayOf(day));
  const positions = (weekdays.length ? weekdays : [weekdayOf(day)])
    .map(mondayFirst)
    .sort((a, b) => a - b);
  const later = positions.find((candidate) => candidate > position);
  return addDays(
    day,
    later === undefined
      ? interval * 7 - position + positions[0]!
      : later - position,
  );
}
