import { z } from 'zod';

export const bookSchema = z.object({
  title: z.string().trim().min(1).max(200),
  author: z.string().max(200),
  status: z.enum(['queue', 'reading', 'done']),
  pages: z.number().int().min(1).max(100_000).nullable(),
  startedAt: z.string().nullable(),
  doneAt: z.string().nullable(),
  file: z
    .object({ size: z.number(), hash: z.string(), cover: z.boolean() })
    .nullable(),
  createdAt: z.string(),
});

export const bookProgressSchema = z.object({
  bookId: z.string(),
  percent: z.number().min(0).max(100),
  at: z.string(),
});

export type BookData = z.infer<typeof bookSchema>;
export type Book = BookData & { id: string };
export type BookStatus = BookData['status'];
export type BookProgress = z.infer<typeof bookProgressSchema>;

export const BOOK_STATUSES: { value: BookStatus; label: string }[] = [
  { value: 'queue', label: 'Na fila' },
  { value: 'reading', label: 'Lendo' },
  { value: 'done', label: 'Lido' },
];

export interface ShelvedBook {
  book: Book;
  percent: number;
  at: string | null;
}

export type Shelves = Record<BookStatus, ShelvedBook[]>;

export function shelvesOf(
  books: readonly Book[],
  progress: readonly BookProgress[],
): Shelves {
  const byBook = new Map(progress.map((item) => [item.bookId, item]));
  const on = (status: BookStatus) =>
    books
      .filter((book) => book.status === status)
      .map((book) => ({
        book,
        percent: percentOf(book, byBook.get(book.id)),
        at: byBook.get(book.id)?.at ?? null,
      }));
  const lastTouched = ({ book, at }: ShelvedBook) =>
    at ?? book.startedAt ?? book.createdAt;
  return {
    reading: on('reading').sort((a, b) =>
      lastTouched(b).localeCompare(lastTouched(a)),
    ),
    queue: on('queue').sort((a, b) =>
      a.book.createdAt.localeCompare(b.book.createdAt),
    ),
    done: on('done').sort((a, b) =>
      (b.book.doneAt ?? '').localeCompare(a.book.doneAt ?? ''),
    ),
  };
}

export function percentOf(
  { status }: Pick<Book, 'status'>,
  progress: BookProgress | undefined,
): number {
  return status === 'done' ? 100 : (progress?.percent ?? 0);
}

export const pageAt = (percent: number, pages: number): number =>
  Math.round((percent / 100) * pages);

export const percentAt = (page: number, pages: number): number =>
  Math.round(Math.min(1, Math.max(0, page / pages)) * 10_000) / 100;

export function withStatus(
  book: BookData,
  status: BookStatus,
  now: string,
): BookData {
  return {
    ...book,
    status,
    startedAt: status === 'queue' ? null : (book.startedAt ?? now),
    doneAt: status === 'done' ? (book.doneAt ?? now) : null,
  };
}

export function statusAfter(current: BookStatus, percent: number): BookStatus {
  if (percent >= 100) {
    return 'done';
  }
  return current === 'queue' && percent === 0 ? 'queue' : 'reading';
}
