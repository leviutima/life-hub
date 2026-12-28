import { expect, it } from 'vitest';
import {
  formatAgo,
  formatAmount,
  formatBytes,
  formatDuration,
  formatMoney,
  formatPercent,
  parseAmount,
} from './format';

it.each([
  [0, '0 B'],
  [120_033_280, '114 MB'],
  [1_306_607_616, '1,2 GB'],
  [237_028_814_848, '221 GB'],
])('writes %i bytes as %s', (bytes, text) => {
  expect(formatBytes(bytes)).toBe(text);
});

it.each([
  [20, 'menos de 1 min'],
  [300, '5 min'],
  [7200, '2 h'],
  [72_489, '20 h 8 min'],
  [183_600, '2 d 3 h'],
])('writes %i seconds as %s', (seconds, text) => {
  expect(formatDuration(seconds)).toBe(text);
});

it('writes how long ago, even with the phone clock behind', () => {
  const moment = '2026-01-01T12:00:00.000Z';
  expect(formatAgo(moment, Date.parse(moment) + 600_000)).toBe('há 10 min');
  expect(formatAgo(moment, Date.parse(moment) - 5_000)).toBe('agora há pouco');
  expect(formatPercent(11.06)).toBe('11%');
});

it.each([
  [0, '0'],
  [12.5, '12,5'],
  [10_000, '10.000'],
  [-1234567.891, '-1.234.567,89'],
])('writes the amount %d as %s', (value, text) => {
  expect(formatAmount(value)).toBe(text);
});

it.each([
  ['10.000,50', 10_000.5],
  ['1.234.567', 1_234_567],
  ['12.5', 12.5],
  ['12,', 12],
  ['', null],
  ['abc', null],
  ['1,2,3', null],
])('reads the amount %s', (text, value) => {
  expect(parseAmount(text)).toBe(value);
});

it.each([
  [0, 'R$ 0,00'],
  [35.5, 'R$ 35,50'],
  [1234.567, 'R$ 1.234,57'],
])('writes %f as money', (value, text) => {
  expect(formatMoney(value)).toBe(text);
});
