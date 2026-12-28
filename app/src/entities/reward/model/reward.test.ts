import { expect, it } from 'vitest';
import { byLevel, describeReward, type Reward } from './reward';

const reward = (changes: Partial<Reward> = {}): Reward => ({
  id: 'r',
  title: 'Livro',
  level: 5,
  claimedAt: null,
  createdAt: '2026-12-28T12:00:00.000Z',
  ...changes,
});

it('opens at its level and stays open', () => {
  expect(describeReward(reward(), 4)).toBe('Nível 5');
  expect(describeReward(reward(), 5)).toBe('Liberado');
  expect(describeReward(reward(), 9)).toBe('Liberado');
  expect(
    describeReward(reward({ claimedAt: '2026-12-28T12:00:00.000Z' }), 9),
  ).toBe('Aproveitado');
});

it('puts the closest rewards first', () => {
  const list = [reward({ level: 10 }), reward({ level: 2 })].sort(byLevel);
  expect(list.map(({ level }) => level)).toEqual([2, 10]);
});
