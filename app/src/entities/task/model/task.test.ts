import { describe, expect, it } from 'vitest';
import { agendaOf, doneOn } from './agenda';
import { complete, reopen } from './completion';
import {
  advance,
  dayAfter,
  describeRepeat,
  movedTo,
  repeatEvery,
} from './repeat';
import { newTask, type Task, type TaskData } from './task';

const TODAY = '2026-12-26';
const task = (id: string, changes: Partial<TaskData> = {}): Task => ({
  id,
  ...newTask(id, '2026-12-01T12:00:00.000Z', changes),
});

describe('repeat', () => {
  it.each([
    [repeatEvery('day', TODAY), TODAY, '2026-12-27'],
    [repeatEvery('day', TODAY, { interval: 3 }), TODAY, '2026-12-29'],
    [repeatEvery('week', TODAY), TODAY, '2027-01-02'],
    [
      repeatEvery('week', TODAY, { weekdays: [1, 3] }),
      '2026-12-28',
      '2026-12-30',
    ],
    [
      repeatEvery('week', TODAY, { weekdays: [1, 3] }),
      '2026-12-30',
      '2027-01-04',
    ],
    [
      repeatEvery('week', TODAY, { weekdays: [6, 0] }),
      '2026-12-26',
      '2026-12-27',
    ],
    [
      repeatEvery('week', TODAY, { weekdays: [1], interval: 2 }),
      '2026-12-28',
      '2027-01-11',
    ],
    [repeatEvery('month', '2026-12-31'), '2027-01-31', '2027-02-28'],
    [repeatEvery('month', '2026-12-31'), '2027-02-28', '2027-03-31'],
    [repeatEvery('year', '2028-02-29'), '2028-02-29', '2029-02-28'],
  ])('of %o goes from %s to %s', (repeat, day, next) => {
    expect(dayAfter(repeat, day)).toBe(next);
  });

  it('skips the days that already went by', () => {
    expect(advance(repeatEvery('day', TODAY), '2026-11-01', TODAY)).toBe(
      '2026-12-27',
    );
    expect(advance(repeatEvery('day', TODAY), '2026-12-28', TODAY)).toBe(
      '2026-12-29',
    );
  });

  it('follows the task when its day changes', () => {
    expect(movedTo(repeatEvery('month', TODAY), '2026-12-05').monthDay).toBe(5);
    expect(movedTo(repeatEvery('week', TODAY), '2026-12-28').weekdays).toEqual([
      1,
    ]);
    const twice = repeatEvery('week', TODAY, { weekdays: [1, 3] });
    expect(movedTo(twice, '2026-12-28')).toBe(twice);
  });

  it.each([
    [repeatEvery('day', TODAY), 'Todo dia'],
    [repeatEvery('week', TODAY, { weekdays: [5, 4, 3, 2, 1] }), 'Dias úteis'],
    [repeatEvery('week', TODAY, { weekdays: [0, 3, 1] }), 'seg, qua, dom'],
    [repeatEvery('month', TODAY, { interval: 2 }), 'A cada 2 meses'],
  ])('writes %o as %s', (repeat, text) => {
    expect(describeRepeat(repeat)).toBe(text);
  });
});

describe('completing', () => {
  const at = '2026-12-26T15:00:00.000Z';

  it('marks a common task and takes the mark back', () => {
    const [done] = complete(task('t'), at, TODAY);
    expect(done).toMatchObject({ id: 't', data: { doneAt: at } });
    expect(reopen(task('t', { doneAt: at }), undefined)).toMatchObject([
      { id: 't', data: { doneAt: null } },
    ]);
  });

  it('keeps a done copy of a repeating task and moves it on', () => {
    const daily = task('t', {
      day: '2026-12-24',
      repeat: repeatEvery('day', TODAY),
      goalId: 'g',
    });
    const changes = complete(daily, at, TODAY);
    expect(changes).toMatchObject([
      {
        id: 't:2026-12-24',
        data: { doneAt: at, repeat: null, seriesId: 't', goalId: 'g' },
      },
      { id: 't', data: { day: '2026-12-27', doneAt: null } },
    ]);
    const [copy, series] = changes.map(({ id, data }) => ({ id, ...data! }));
    expect(reopen(copy!, series)).toMatchObject([
      { id: 't:2026-12-24', data: null },
      { id: 't', data: { day: '2026-12-24' } },
    ]);
  });

  it('keeps the copy when the repeating task no longer exists', () => {
    const copy = task('t:1', { seriesId: 't', doneAt: at });
    expect(reopen(copy, undefined)).toMatchObject([
      { id: 't:1', data: { doneAt: null } },
    ]);
  });
});

describe('agenda', () => {
  it('puts each task in its place, by time', () => {
    const agenda = agendaOf(
      [
        task('no time', { day: TODAY }),
        task('evening', { day: TODAY, time: '19:00' }),
        task('morning', { day: TODAY, time: '08:00' }),
        task('late', { day: '2026-12-20' }),
        task('tomorrow', { day: '2026-12-27' }),
        task('week', { day: '2027-01-02' }),
        task('later', { day: '2027-01-03' }),
        task('someday'),
        task('done', { day: TODAY, doneAt: '2026-12-26T15:00:00.000Z' }),
      ],
      TODAY,
    );
    expect(
      Object.values(agenda).map((tasks: Task[]) => tasks.map(({ id }) => id)),
    ).toEqual([
      ['late'],
      ['morning', 'evening', 'no time'],
      ['tomorrow'],
      ['week'],
      ['later'],
      ['someday'],
    ]);
  });

  it('knows what was done today', () => {
    const done = [
      task('a', { doneAt: '2026-12-26T15:00:00.000Z' }),
      task('b', { doneAt: '2026-12-26T16:00:00.000Z' }),
      task('c', { doneAt: '2026-12-20T16:00:00.000Z' }),
    ];
    expect(doneOn(done, TODAY).map(({ id }) => id)).toEqual(['b', 'a']);
  });
});
