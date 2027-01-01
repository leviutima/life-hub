import { collection, createId, useCollection } from '@/shared/records';
import {
  bookProgressSchema,
  bookSchema,
  statusAfter,
  withStatus,
  type Book,
  type BookData,
  type BookStatus,
} from '../model/book';
import { removeBookFile } from './book-files';

export const books = collection('book', bookSchema);
export const bookProgress = collection('book_progress', bookProgressSchema);

export const useBooks = () => useCollection(books);
export const useBookProgress = () => useCollection(bookProgress);

export function useBook(id: string): Book | undefined {
  return useBooks().find((book) => book.id === id);
}

export function addBook(
  data: Pick<BookData, 'title' | 'author' | 'pages'>,
): string {
  const id = createId();
  books.put(id, {
    ...data,
    status: 'queue',
    startedAt: null,
    doneAt: null,
    file: null,
    createdAt: new Date().toISOString(),
  });
  return id;
}

export function setBookStatus(id: string, status: BookStatus): void {
  const book = books.find(id);
  if (!book) {
    return;
  }
  const now = new Date().toISOString();
  books.update(id, withStatus(book, status, now));
  if (status !== 'done' && (bookProgress.find(id)?.percent ?? 0) >= 100) {
    bookProgress.put(id, { bookId: id, percent: 0, at: now });
  }
}

export function setBookProgress(id: string, percent: number): void {
  const book = books.find(id);
  if (!book) {
    return;
  }
  bookProgress.put(id, {
    bookId: id,
    percent,
    at: new Date().toISOString(),
  });
  const status = statusAfter(book.status, percent);
  if (status !== book.status) {
    setBookStatus(id, status);
  }
}

export function removeBook(id: string): void {
  if (bookProgress.find(id)) {
    bookProgress.remove(id);
  }
  books.remove(id);
  void removeBookFile(id);
}
