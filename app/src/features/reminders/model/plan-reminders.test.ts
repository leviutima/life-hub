import { describe, expect, it } from 'vitest';
import { EVERY_DAY, type Habit } from '@/entities/habit/model/habit';
import { repeatEvery } from '@/entities/task/model/repeat';
import { newTask, type TaskData } from '@/entities/task/model/task';
import { momentOf } from '@/shared/lib/calendar';
import { compareReminders, planReminders } from './plan-reminders';

const now = momentOf('2026-12-26', '12:00');
const task = (changes: Partial<TaskData>) => ({
  id: 't',
  ...newTask('Pagar', '2026-12-01T12:00:00.000Z', {
    day: '2026-12-27',
    time: '09:00',
    reminder: 0,
    ...changes,
  }),
});
const habit = (changes: Partial<Habit> = {}): Habit => ({
  id: 'h',
  title: 'Ler',
  weekdays: EVERY_DAY,
  time: '08:00',
  archived: false,
  createdAt: '2026-12-01T12:00:00.000Z',
  ...changes,
});
const plan = (sources: Partial<Parameters<typeof planReminders>[0]>) =>
  planReminders(
    {
      tasks: [],
      habits: [],
      checks: [],
      skips: [],
      daysOff: [],
      entries: [],
      ...sources,
    },
    now,
  );

describe('planReminders', () => {
  it('asks how it went when the pause ends, without naming the impulse', () => {
    const entry = {
      id: 'e',
      impulseId: 'i',
      at: new Date(now).toISOString(),
      pauseUntil: new Date(now + 600_000).toISOString(),
      outcome: null,
      free: false,
      place: null,
      feeling: null,
    };
    expect(plan({ entries: [entry] })).toEqual([
      {
        id: 'urge:e',
        title: 'Como foi?',
        body: 'Toque para contar.',
        at: now + 600_000,
        url: '/urge/e',
      },
    ]);
    expect(plan({ entries: [{ ...entry, outcome: 'resisted' }] })).toEqual([]);
    expect(plan({ entries: [{ ...entry, pauseUntil: null }] })).toEqual([]);
  });

  it('reminds at the time or before it', () => {
    expect(plan({ tasks: [task({})] })).toMatchObject([
      {
        title: 'Pagar',
        body: 'Hoje às 09:00',
        at: momentOf('2026-12-27', '09:00'),
      },
    ]);
    expect(
      plan({ tasks: [task({ reminder: 1440, time: '13:00' })] }),
    ).toMatchObject([
      { body: 'Amanhã às 13:00', at: momentOf('2026-12-26', '13:00') },
    ]);
  });

  it.each([
    [{ reminder: null }],
    [{ time: null }],
    [{ day: null }],
    [{ day: '2026-12-26' }],
    [{ day: '2027-02-01' }],
    [{ doneAt: '2026-12-26T12:00:00.000Z' }],
  ])('does not remind of a task with %o', (changes) => {
    expect(plan({ tasks: [task(changes)] })).toEqual([]);
  });

  it('reminds of the next times even when the last one was not done', () => {
    const daily = task({
      day: '2026-12-01',
      repeat: repeatEvery('day', '2026-12-01'),
    });
    const reminders = plan({ tasks: [daily] });
    expect(reminders).toHaveLength(14);
    expect(reminders[0]!.at).toBe(momentOf('2026-12-27', '09:00'));
  });

  it('reminds of a habit on its days, unless it is already checked', () => {
    const reminders = plan({
      habits: [
        habit({ weekdays: [1] }),
        habit({ archived: true }),
        habit({ time: null }),
      ],
      checks: [{ habitId: 'h', day: '2026-12-28' }],
    });
    expect(reminders.map(({ at }) => at)).toEqual([
      momentOf('2027-01-04', '08:00'),
    ]);
  });

  it('does not remind of a skipped habit or of any on a day off', () => {
    const reminders = plan({
      habits: [habit({ weekdays: [1, 2, 3] })],
      skips: [{ habitId: 'h', day: '2026-12-28', reason: 'tired' }],
      daysOff: [{ day: '2026-12-29' }],
    });
    expect(reminders[0]!.at).toBe(momentOf('2026-12-30', '08:00'));
    expect(
      plan({ tasks: [task({})], daysOff: [{ day: '2026-12-27' }] }),
    ).toHaveLength(1);
  });

  it('keeps only the nearest ones when there are too many', () => {
    const habits = Array.from({ length: 10 }, (_, index) =>
      habit({ id: `h${index}` }),
    );
    expect(plan({ habits })).toHaveLength(100);
  });
});

it('changes only the reminders that changed', () => {
  const [reminder] = plan({ tasks: [task({})] });
  const same = { ...reminder! };
  expect(compareReminders([reminder!], [same])).toEqual({
    cancel: [],
    schedule: [],
  });
  expect(
    compareReminders(
      [reminder!],
      [
        { ...same, title: 'Antigo' },
        { ...same, id: 'gone' },
      ],
    ),
  ).toEqual({ cancel: [same.id, 'gone'], schedule: [reminder] });
});
