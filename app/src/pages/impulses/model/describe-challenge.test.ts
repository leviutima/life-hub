import { expect, it } from 'vitest';
import { describeChallenge } from './describe-challenge';

it('describes the first challenge', () => {
  const wins = { kind: 'wins', target: 3 } as const;
  expect(describeChallenge({ ...wins, current: 1, state: 'open' })).toEqual({
    title: 'Vencer 3 vontades',
    detail: '1 de 3 até agora.',
  });
  expect(describeChallenge({ ...wins, current: 4, state: 'done' }).detail).toBe(
    'Cumprido.',
  );
});

it.each([
  [0, 0, 'open', 'Uma semana sem recaída', 'Nenhuma até agora.'],
  [1, 0, 'open', 'No máximo 1 recaída', 'Nenhuma até agora.'],
  [2, 2, 'open', 'No máximo 2 recaídas', '2 de 2. Ainda está valendo.'],
  [2, 1, 'done', 'No máximo 2 recaídas', 'Cumprido.'],
] as const)(
  'describes a limit of %i with %i',
  (target, current, state, title, detail) => {
    expect(
      describeChallenge({ kind: 'relapses', target, current, state }),
    ).toEqual({ title, detail });
  },
);

it('does not blame who went over the limit', () => {
  const { detail } = describeChallenge({
    kind: 'relapses',
    target: 0,
    current: 1,
    state: 'missed',
  });
  expect(detail).toContain('Na segunda começa outro');
});
