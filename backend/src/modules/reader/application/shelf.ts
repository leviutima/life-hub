import { Injectable } from '@nestjs/common';
import type { BookData } from '../../books/domain/reading.js';
import { RecordKind } from '../../records/domain/entities/record.entity.js';
import { bookDataSchema } from '../../records/domain/record-data.schemas.js';
import {
  type OwnedRecords,
  RecordRepository,
} from '../../records/domain/repositories/record.repository.js';

export interface ShelvedBook {
  id: string;
  data: BookData;
}

const ORDER: Record<BookData['status'], number> = {
  reading: 0,
  queue: 1,
  done: 2,
};

@Injectable()
export class Shelf {
  constructor(private readonly records: RecordRepository) {}

  withFile(owner: string): Promise<ShelvedBook[]> {
    return this.records.exclusively(owner, async (records) =>
      (await booksIn(records))
        .filter(({ data }) => data.file)
        .sort(
          ({ data: a }, { data: b }) =>
            ORDER[a.status] - ORDER[b.status] ||
            a.title.localeCompare(b.title, 'pt-BR'),
        ),
    );
  }
}

export async function booksIn(records: OwnedRecords): Promise<ShelvedBook[]> {
  return (await records.existing([RecordKind.BOOK])).flatMap(({ id, data }) => {
    const parsed = bookDataSchema.safeParse(data);
    return parsed.success ? [{ id, data: parsed.data }] : [];
  });
}

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function byTitle(
  title: string,
  books: readonly ShelvedBook[],
): ShelvedBook | undefined {
  const wanted = plain(title);
  return wanted
    ? books.find(({ data }) => plain(data.title) === wanted)
    : undefined;
}
