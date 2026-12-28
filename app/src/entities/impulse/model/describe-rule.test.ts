import { expect, it } from 'vitest';
import { describeRule } from './describe-rule';

it.each([
  [{ freeDays: [], archived: false }, 'Nenhum dia livre'],
  [{ freeDays: [3, 6], archived: false }, 'Livre: qua, sáb'],
  [
    { freeDays: [0, 1, 2, 3, 4, 5, 6], archived: false },
    'Todos os dias livres',
  ],
  [{ freeDays: [6], archived: true }, 'Pausado'],
])('describes the rule of %o', (impulse, text) => {
  expect(describeRule(impulse)).toBe(text);
});
