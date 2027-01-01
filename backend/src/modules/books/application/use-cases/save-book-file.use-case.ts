import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { write } from '../../../records/application/record-writer.js';
import { RecordKind } from '../../../records/domain/entities/record.entity.js';
import { RecordRepository } from '../../../records/domain/repositories/record.repository.js';
import { BookFiles } from '../ports/book-files.js';
import { EpubReader } from '../ports/epub-reader.js';

export interface SaveBookFileInput {
  owner: string;
  id: string;
  content: Uint8Array;
}

@Injectable()
export class SaveBookFileUseCase {
  constructor(
    private readonly reader: EpubReader,
    private readonly files: BookFiles,
    private readonly records: RecordRepository,
    private readonly clock: Clock,
  ) {}

  async execute({ owner, id, content }: SaveBookFileInput): Promise<void> {
    const { title, author, cover } = this.reader.read(content);
    await this.files.save(owner, id, content, cover);
    const file = {
      size: content.length,
      hash: createHash('sha256').update(content).digest('hex'),
      cover: cover !== null,
    };
    const now = this.clock.now();
    const key = { kind: RecordKind.BOOK, id };
    await this.records.exclusively(owner, async (records) => {
      const [current] = await records.find([key]);
      const data = current?.data ?? {
        title,
        author,
        status: 'queue',
        pages: null,
        startedAt: null,
        doneAt: null,
        createdAt: now.toISOString(),
      };
      await write(records, [{ ...key, data: { ...data, file } }], now);
    });
    await this.removeDeleted(owner);
  }

  private async removeDeleted(owner: string): Promise<void> {
    const keys = (await this.files.ids(owner)).map((id) => ({
      kind: RecordKind.BOOK,
      id,
    }));
    const stored = await this.records.exclusively(owner, (records) =>
      records.find(keys),
    );
    for (const { id, data } of stored) {
      if (data === null) {
        await this.files.remove(owner, id);
      }
    }
  }
}
