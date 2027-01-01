import type { StoredRecord } from '../../records/domain/entities/record.entity.js';
import { toEvents } from './record-events.js';

const now = new Date('2026-12-28T12:00:00Z');
const record = (changes: Partial<StoredRecord>): StoredRecord => ({
  kind: 'task',
  id: 't1',
  version: 1,
  editedAt: new Date('2026-12-28T10:00:00Z'),
  data: {
    title: 'Pagar internet',
    notes: 'só para mim',
    doneAt: null,
    createdAt: '2026-12-28T09:00:00.000Z',
  },
  ...changes,
});
const types = (changes: Partial<StoredRecord>) =>
  toEvents(record(changes), now).map(({ type }) => type);

describe('toEvents', () => {
  it('tells when a task was created and changed, without its notes', () => {
    const events = toEvents(record({}), now);
    expect(events.map(({ type }) => type)).toEqual([
      'task.created',
      'task.changed',
    ]);
    expect(events[0].at).toEqual(new Date('2026-12-28T09:00:00Z'));
    expect(events[0].data).toMatchObject({ id: 't1', title: 'Pagar internet' });
    expect(JSON.stringify(events)).not.toContain('só para mim');
  });

  it('gives the same identifiers when the same record is sent again', () => {
    const ids = () => toEvents(record({ version: 9 }), now).map(({ id }) => id);
    expect(ids()).toEqual(toEvents(record({}), now).map(({ id }) => id));
  });

  it('tells a new record from an edited one', () => {
    expect(types({ editedAt: new Date('2026-12-28T09:00:00Z') })).toEqual([
      'task.created',
    ]);
  });

  it('tells when something was completed or deleted', () => {
    const data = { ...record({}).data, doneAt: '2026-12-28T09:30:00.000Z' };
    expect(types({ data })).toContain('task.completed');
    expect(types({ data, kind: 'goal' })).toContain('goal.completed');
    expect(types({ data: null })).toEqual(['task.deleted']);
  });

  it('tells when a habit was checked and unchecked', () => {
    const data = { habitId: 'h1', day: '2026-12-28' };
    expect(types({ kind: 'habit_check', data })).toEqual(['habit.checked']);
    expect(types({ kind: 'habit_check', data: null })).toEqual([
      'habit.unchecked',
    ]);
  });

  it('tells when a habit was skipped, and why', () => {
    const data = { habitId: 'h1', day: '2026-12-28', reason: 'tired' };
    const [event] = toEvents(record({ kind: 'habit_skip', data }), now);
    expect(event).toMatchObject({ type: 'habit.skipped', data });
    expect(types({ kind: 'habit_skip', data: null })).toEqual([
      'habit.unskipped',
    ]);
  });

  it('tells when a day off was marked and unmarked', () => {
    const data = { day: '2026-12-28' };
    const [event] = toEvents(record({ kind: 'day_off', data }), now);
    expect(event).toMatchObject({ type: 'day_off.marked', data });
    expect(types({ kind: 'day_off', data: null })).toEqual([
      'day_off.unmarked',
    ]);
  });

  it('tells how a book is going, without its file', () => {
    const file = { size: 1, hash: 'secret-hash', cover: true };
    const data = { ...record({}).data, author: 'Ana', status: 'done', file };
    const done = { ...data, doneAt: '2026-12-28T09:30:00.000Z' };
    const events = toEvents(record({ kind: 'book', data: done }), now);
    expect(events.map(({ type }) => type)).toContain('book.completed');
    expect(JSON.stringify(events)).not.toContain('secret-hash');
    expect(
      types({ kind: 'book_progress', data: { bookId: 'b1', percent: 40 } }),
    ).toEqual(['book.progressed']);
  });

  it('never dates something in the future', () => {
    const [event] = toEvents(
      record({ data: null, editedAt: new Date('2027-01-01T00:00:00Z') }),
      now,
    );
    expect(event.at).toEqual(now);
  });

  it.each(['impulse', 'impulse_entry', 'impulse_day', 'reward', 'other'])(
    'never tells anything about %s',
    (kind) => {
      expect(types({ kind })).toEqual([]);
      expect(types({ kind, data: null })).toEqual([]);
    },
  );
});
