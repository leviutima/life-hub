import { expect, it } from 'vitest';
import { repeatEvery } from './repeat';
import { withDay, withRepeat, withTime } from './schedule';

const TODAY = '2026-12-26';
const empty = { day: null, time: null, reminder: null, repeat: null };

it('needs a day to have a time or to repeat', () => {
  expect(withTime(empty, '09:00', TODAY)).toEqual({
    ...empty,
    day: TODAY,
    time: '09:00',
    reminder: 0,
  });
  const daily = repeatEvery('day', TODAY);
  expect(withRepeat(empty, daily, TODAY).day).toBe(TODAY);
  expect(withRepeat(empty, null, TODAY)).toEqual(empty);
  expect(
    withDay({ day: TODAY, time: '09:00', reminder: 0, repeat: daily }, null),
  ).toEqual(empty);
});

it('keeps the chosen reminder when the time changes and drops it without a time', () => {
  const task = { day: TODAY, time: '09:00', reminder: 60, repeat: null };
  expect(withTime(task, '10:00', TODAY).reminder).toBe(60);
  expect(withTime({ ...task, reminder: null }, '10:00', TODAY).reminder).toBe(
    null,
  );
  expect(withTime(task, null, TODAY)).toEqual({
    ...task,
    time: null,
    reminder: null,
  });
});

it('moves to the first chosen weekday', () => {
  const mondays = repeatEvery('week', TODAY, { weekdays: [1], interval: 2 });
  expect(withRepeat(empty, mondays, TODAY).day).toBe('2026-12-28');
  const saturdays = repeatEvery('week', TODAY, { weekdays: [6] });
  expect(withRepeat(empty, saturdays, TODAY).day).toBe(TODAY);
});
