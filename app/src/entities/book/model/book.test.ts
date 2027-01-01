import { describe, expect, it } from 'vitest';
import {
  pageAt,
  percentAt,
  shelvesOf,
  statusAfter,
  withStatus,
  type Book,
} from './book';

const now = '2027-01-10T12:00:00.000Z';
const book = (id: string, changes: Partial<Book> = {}): Book => ({
  id,
  title: id,
  author: '',
  status: 'queue',
  pages: null,
  startedAt: null,
  doneAt: null,
  file: null,
  createdAt: '2027-01-01T12:00:00.000Z',
  ...changes,
});

describe('the shelves', () => {
  it('puts first what was read last', () => {
    const books = [
      book('a', { status: 'reading', startedAt: '2027-01-03T12:00:00.000Z' }),
      book('b', { status: 'reading', startedAt: '2027-01-02T12:00:00.000Z' }),
      book('new', { createdAt: '2027-01-05T12:00:00.000Z' }),
      book('old'),
      book('first', { status: 'done', doneAt: '2027-01-04T12:00:00.000Z' }),
      book('last', { status: 'done', doneAt: '2027-01-08T12:00:00.000Z' }),
    ];
    const { reading, queue, done } = shelvesOf(books, [
      { bookId: 'b', percent: 40, at: '2027-01-09T12:00:00.000Z' },
      { bookId: 'last', percent: 97, at: now },
    ]);
    expect(reading.map(({ book: { id }, percent }) => [id, percent])).toEqual([
      ['b', 40],
      ['a', 0],
    ]);
    expect(queue.map(({ book: { id } }) => id)).toEqual(['old', 'new']);
    expect(done.map(({ book: { id }, percent }) => [id, percent])).toEqual([
      ['last', 100],
      ['first', 100],
    ]);
  });
});

describe('the progress', () => {
  it('goes from the page to the percentage and back', () => {
    for (const page of [0, 1, 137, 411, 412]) {
      expect(pageAt(percentAt(page, 412), 412)).toBe(page);
    }
    expect(percentAt(500, 412)).toBe(100);
    expect(percentAt(-1, 412)).toBe(0);
  });

  it('moves the book between the shelves', () => {
    expect(statusAfter('queue', 0)).toBe('queue');
    expect(statusAfter('queue', 1)).toBe('reading');
    expect(statusAfter('reading', 0)).toBe('reading');
    expect(statusAfter('reading', 100)).toBe('done');
    expect(statusAfter('done', 50)).toBe('reading');
  });

  it('keeps the first dates and forgets the ones undone', () => {
    const reading = withStatus(book('a'), 'reading', now);
    expect(reading).toMatchObject({ startedAt: now, doneAt: null });
    const later = '2027-02-01T12:00:00.000Z';
    const done = withStatus(reading, 'done', later);
    expect(done).toMatchObject({ startedAt: now, doneAt: later });
    expect(withStatus(done, 'done', now).doneAt).toBe(later);
    expect(withStatus(done, 'queue', now)).toMatchObject({
      startedAt: null,
      doneAt: null,
    });
  });
});
