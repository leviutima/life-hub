import { expect, it } from 'vitest';
import { clockOf } from './clock';

it('shows the recording time in minutes and seconds', () => {
  expect([-5, 0, 999, 4200, 19_999, 61_000].map(clockOf)).toEqual([
    '0:00',
    '0:00',
    '0:00',
    '0:04',
    '0:19',
    '1:01',
  ]);
});
