import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { BookFiles } from '../../../books/application/ports/book-files.js';
import { percentOf, readUpTo } from '../../../books/domain/reading.js';
import { write } from '../../../records/application/record-writer.js';
import { RecordKind } from '../../../records/domain/entities/record.entity.js';
import { RecordRepository } from '../../../records/domain/repositories/record.repository.js';
import { documentIdsByName } from '../../domain/file-name.js';
import type { ReaderPosition } from '../../domain/position.js';
import { ReaderPositionRepository } from '../../domain/repositories/reader-position.repository.js';
import { booksIn, type ShelvedBook } from '../shelf.js';

export interface SavePositionInput extends Omit<ReaderPosition, 'at'> {
  owner: string;
  title: string;
  author: string;
}

const LONGEST_TEXT = 200;

@Injectable()
export class SavePositionUseCase {
  constructor(
    private readonly positions: ReaderPositionRepository,
    private readonly records: RecordRepository,
    private readonly files: BookFiles,
    private readonly clock: Clock,
  ) {}

  async execute({
    owner,
    title,
    author,
    ...position
  }: SavePositionInput): Promise<Date> {
    const now = this.clock.now();
    const percent = percentOf(position.percentage);
    const known = await this.positions.find(owner, position.document);
    const bookId = await this.records.exclusively(owner, async (records) => {
      const books = await booksIn(records);
      const book =
        books.find(({ id }) => id === known?.bookId) ??
        (await this.byFile(owner, position.document, books)) ??
        byTitle(title, books) ??
        newBook(title, author, now);
      if (!book || book.data.status === 'done') {
        return book?.id ?? null;
      }
      const { id, data } = book;
      await write(
        records,
        [
          {
            kind: RecordKind.BOOK,
            id,
            data: { ...readUpTo(data, percent, now) },
          },
          {
            kind: RecordKind.BOOK_PROGRESS,
            id,
            data: { bookId: id, percent, at: now.toISOString() },
          },
        ],
        now,
      );
      return id;
    });
    await this.positions.save(owner, { ...position, at: now }, bookId);
    return now;
  }

  private async byFile(
    owner: string,
    document: string,
    books: readonly ShelvedBook[],
  ): Promise<ShelvedBook | undefined> {
    for (const book of books) {
      const { title, author, file } = book.data;
      if (
        file &&
        (documentIdsByName(title, author).includes(document) ||
          (await this.files.documentId(owner, book.id)) === document)
      ) {
        return book;
      }
    }
    return undefined;
  }
}

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

function byTitle(
  title: string,
  books: readonly ShelvedBook[],
): ShelvedBook | undefined {
  const wanted = plain(title);
  return wanted
    ? books.find(({ data }) => plain(data.title) === wanted)
    : undefined;
}

function newBook(
  title: string,
  author: string,
  now: Date,
): ShelvedBook | undefined {
  const name = title.trim().slice(0, LONGEST_TEXT).trim();
  return name
    ? {
        id: randomUUID(),
        data: {
          title: name,
          author: author.trim().slice(0, LONGEST_TEXT),
          status: 'queue',
          pages: null,
          startedAt: null,
          doneAt: null,
          file: null,
          createdAt: now.toISOString(),
        },
      }
    : undefined;
}
