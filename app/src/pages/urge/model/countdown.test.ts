import { expect, it } from 'vitest';
import { countdownOf } from './countdown';

it('counts down to the end of the pause', () => {
  expect(countdownOf(0, 600_000, 0)).toEqual({ text: '10:00', percent: 0 });
  expect(countdownOf(0, 600_000, 300_500)).toMatchObject({ text: '5:00' });
  expect(countdownOf(0, 600_000, 595_000)).toMatchObject({ text: '0:05' });
  expect(countdownOf(0, 600_000, 700_000)).toEqual({
    text: '0:00',
    percent: 100,
  });
});

it('does not pass the start when the clock goes back', () => {
  expect(countdownOf(1000, 601_000, 0)).toEqual({ text: '10:00', percent: 0 });
});
