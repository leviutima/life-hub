import type { z } from 'zod';
import type { bookDataSchema } from '../../records/domain/record-data.schemas.js';

export type BookData = z.infer<typeof bookDataSchema>;

const FINISHED = 99.5;

export const percentOf = (fraction: number): number => {
  const percent = Math.round(Math.min(1, Math.max(0, fraction)) * 10_000) / 100;
  return percent >= FINISHED ? 100 : percent;
};

export function readUpTo(book: BookData, percent: number, now: Date): BookData {
  if (percent === 0 && book.status === 'queue') {
    return book;
  }
  const at = now.toISOString();
  const done = percent === 100;
  return {
    ...book,
    status: done ? 'done' : 'reading',
    startedAt: book.startedAt ?? at,
    doneAt: done ? at : null,
  };
}
