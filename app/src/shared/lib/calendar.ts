export type Day = string;

export const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const WEEKDAYS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const DAY_MS = 86_400_000;

const pad = (value: number) => String(value).padStart(2, '0');

const partsOf = (day: Day) =>
  day.split('-').map(Number) as [number, number, number];

const utcOf = (day: Day) => {
  const [year, month, date] = partsOf(day);
  return Date.UTC(year, month - 1, date);
};

const fromUtc = (moment: number): Day =>
  new Date(moment).toISOString().slice(0, 10);

export function dayOf(moment: number | string | Date): Day {
  const date = new Date(moment);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function timeOf(moment: number | string | Date): string {
  const date = new Date(moment);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function momentOf(day: Day, time: string): number {
  const [year, month, date] = partsOf(day);
  const [hours, minutes] = time.split(':').map(Number) as [number, number];
  return new Date(year, month - 1, date, hours, minutes).getTime();
}

export function addDays(day: Day, amount: number): Day {
  return fromUtc(utcOf(day) + amount * DAY_MS);
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((utcOf(to) - utcOf(from)) / DAY_MS);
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

export function dayFrom(year: number, month: number, date: number): Day | null {
  const moment = new Date(Date.UTC(year, month - 1, date));
  return moment.getUTCMonth() === month - 1 && moment.getUTCDate() === date
    ? fromUtc(moment.getTime())
    : null;
}

export function formatDay(day: Day, today: Day): string {
  const distance = daysBetween(today, day);
  if (distance === 0) {
    return 'Hoje';
  }
  if (distance === 1) {
    return 'Amanhã';
  }
  if (distance === -1) {
    return 'Ontem';
  }
  const [year, month, date] = partsOf(day);
  const text = `${WEEKDAYS_SHORT[weekdayOf(day)]}, ${date} ${MONTHS[month - 1]!.slice(0, 3)}`;
  return year === partsOf(today)[0] ? text : `${text} ${year}`;
}

export function formatLongDay(day: Day): string {
  const [, month, date] = partsOf(day);
  const text = `${WEEKDAYS[weekdayOf(day)]}, ${date} de ${MONTHS[month - 1]}`;
  return text[0]!.toUpperCase() + text.slice(1);
}
