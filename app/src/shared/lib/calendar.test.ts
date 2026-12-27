import { expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  dayFrom,
  dayOf,
  daysBetween,
  formatDay,
  formatLongDay,
  momentOf,
  timeOf,
  weekdayOf,
} from './calendar';

it('walks through months, years and leap days', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  expect(daysBetween('2026-12-26', '2027-01-02')).toBe(7);
  expect(weekdayOf('2026-12-26')).toBe(6);
});

it('keeps the end of the month in shorter months', () => {
  expect(addMonths('2027-01-31', 1, 31)).toBe('2027-02-28');
  expect(addMonths('2027-02-28', 1, 31)).toBe('2027-03-31');
  expect(addMonths('2026-12-10', 1, 10)).toBe('2027-01-10');
  expect(addMonths('2028-02-29', 12, 29)).toBe('2029-02-28');
});

it('goes from the clock to a day and time and back', () => {
  const moment = momentOf('2026-12-26', '23:05');
  expect(dayOf(moment)).toBe('2026-12-26');
  expect(timeOf(moment)).toBe('23:05');
});

it('refuses days that do not exist', () => {
  expect(dayFrom(2027, 2, 29)).toBeNull();
  expect(dayFrom(2027, 13, 1)).toBeNull();
  expect(dayFrom(2027, 2, 28)).toBe('2027-02-28');
});

it.each([
  ['2026-12-26', 'Hoje'],
  ['2026-12-27', 'Amanhã'],
  ['2026-12-25', 'Ontem'],
  ['2026-12-30', 'qua, 30 dez'],
  ['2027-01-05', 'ter, 5 jan 2027'],
])('writes %s as %s', (day, text) => {
  expect(formatDay(day, '2026-12-26')).toBe(text);
});

it('writes the whole day', () => {
  expect(formatLongDay('2026-12-26')).toBe('Sábado, 26 de dezembro');
});
