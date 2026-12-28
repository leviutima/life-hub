export type Day = string;

const DAY_MS = 86_400_000;

const partsOf = (day: Day) =>
  day.split('-').map(Number) as [number, number, number];

const fromUtc = (moment: number): Day =>
  new Date(moment).toISOString().slice(0, 10);

function utcOf(day: Day): number {
  const [year, month, date] = partsOf(day);
  return Date.UTC(year, month - 1, date);
}

export function dayIn(timeZone: string, moment: string | Date): Day {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(moment));
}

export function timeIn(timeZone: string, moment: string | Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(moment));
}

export function addDays(day: Day, amount: number): Day {
  return fromUtc(utcOf(day) + amount * DAY_MS);
}

export function weekdayOf(day: Day): number {
  return new Date(utcOf(day)).getUTCDay();
}

export function monthDayOf(day: Day): number {
  return partsOf(day)[2];
}

export function addMonths(day: Day, amount: number, monthDay: number): Day {
  const [year, month] = partsOf(day);
  const lastDay = new Date(Date.UTC(year, month + amount, 0)).getUTCDate();
  return fromUtc(
    Date.UTC(year, month - 1 + amount, Math.min(monthDay, lastDay)),
  );
}
