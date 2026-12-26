import {
  addDays,
  addMonths,
  monthDayOf,
  WEEKDAYS_SHORT,
  weekdayOf,
  type Day,
} from '@/shared/lib/calendar';

export type RepeatUnit = 'day' | 'week' | 'month' | 'year';

export interface Repeat {
  unit: RepeatUnit;
  interval: number;
  weekdays: number[];
  monthDay: number | null;
}

export const WORKDAYS = [1, 2, 3, 4, 5];

const units: Record<RepeatUnit, [string, string]> = {
  day: ['Todo dia', 'dias'],
  week: ['Toda semana', 'semanas'],
  month: ['Todo mês', 'meses'],
  year: ['Todo ano', 'anos'],
};

const mondayFirst = (weekday: number) => (weekday + 6) % 7;

export function repeatEvery(
  unit: RepeatUnit,
  day: Day,
  options: { interval?: number; weekdays?: number[] } = {},
): Repeat {
  return {
    unit,
    interval: options.interval ?? 1,
    weekdays: unit === 'week' ? (options.weekdays ?? [weekdayOf(day)]) : [],
    monthDay: unit === 'month' || unit === 'year' ? monthDayOf(day) : null,
  };
}

export function movedTo(repeat: Repeat, day: Day): Repeat {
  if (repeat.unit === 'week') {
    return repeat.weekdays.includes(weekdayOf(day))
      ? repeat
      : {
          ...repeat,
          weekdays:
            repeat.weekdays.length > 1
              ? [...repeat.weekdays, weekdayOf(day)].sort((a, b) => a - b)
              : [weekdayOf(day)],
        };
  }
  return repeat.monthDay === null
    ? repeat
    : { ...repeat, monthDay: monthDayOf(day) };
}

export function dayAfter(repeat: Repeat, day: Day): Day {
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

export function advance(repeat: Repeat, day: Day, today: Day): Day {
  let next = dayAfter(repeat, day);
  while (next <= today) {
    next = dayAfter(repeat, next);
  }
  return next;
}

export function describeRepeat({ unit, interval, weekdays }: Repeat): string {
  const [single, plural] = units[unit];
  const named =
    unit !== 'week' || weekdays.length === 0
      ? null
      : weekdays.length === 7
        ? 'Todo dia'
        : weekdays.length === 5 && WORKDAYS.every((d) => weekdays.includes(d))
          ? 'Dias úteis'
          : describeWeekdays(weekdays);
  if (interval > 1) {
    const every = `A cada ${interval} ${plural}`;
    return named ? `${every}, ${named}` : every;
  }
  return named ?? single;
}

export function describeWeekdays(weekdays: readonly number[]): string {
  return [...weekdays]
    .sort((a, b) => mondayFirst(a) - mondayFirst(b))
    .map((weekday) => WEEKDAYS_SHORT[weekday])
    .join(', ');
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
