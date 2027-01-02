import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { EpubReader } from '../../../books/application/ports/epub-reader.js';
import { SaveBookFileUseCase } from '../../../books/application/use-cases/save-book-file.use-case.js';
import { LARGEST_BOOK } from '../../../books/domain/epub.js';
import { InvalidBookError } from '../../../books/domain/errors.js';
import { documentIdIn, hashIn } from '../../../books/domain/fingerprint.js';
import { RecordRepository } from '../../../records/domain/repositories/record.repository.js';
import { ReaderUnreachableError } from '../../domain/errors.js';
import { ReaderPositionRepository } from '../../domain/repositories/reader-position.repository.js';
import { ReaderDevice, type ReaderFile } from '../ports/reader-device.js';
import { booksIn, byTitle, type ShelvedBook } from '../shelf.js';

export interface BookImport {
  state: 'running' | 'finished' | 'interrupted';
  total: number | null;
  added: number;
  known: number;
  refused: string[];
}

type Outcome = 'added' | 'known' | 'refused';

@Injectable()
export class ImportBooksUseCase {
  private readonly logger = new Logger(ImportBooksUseCase.name);
  private readonly imports = new Map<string, BookImport>();

  constructor(
    private readonly device: ReaderDevice,
    private readonly epub: EpubReader,
    private readonly saveFile: SaveBookFileUseCase,
    private readonly records: RecordRepository,
    private readonly positions: ReaderPositionRepository,
  ) {}

  latest(owner: string): BookImport | null {
    return this.imports.get(owner) ?? null;
  }

  async start(owner: string, address: string): Promise<void> {
    if (this.isRunning(owner)) {
      return;
    }
    await this.device.check(address);
    if (this.isRunning(owner)) {
      return;
    }
    const progress: BookImport = {
      state: 'running',
      total: null,
      added: 0,
      known: 0,
      refused: [],
    };
    this.imports.set(owner, progress);
    void this.run(owner, address, progress);
  }

  private isRunning(owner: string): boolean {
    return this.latest(owner)?.state === 'running';
  }

  private async run(
    owner: string,
    address: string,
    progress: BookImport,
  ): Promise<void> {
    try {
      const files = await this.device.books(address);
      const missing = missingFrom(await this.shelf(owner), files);
      progress.total = files.length;
      progress.known = files.length - missing.length;
      for (const file of missing) {
        const outcome = await this.bring(owner, address, file);
        if (outcome === 'refused') {
          progress.refused.push(file.name);
        } else {
          progress[outcome] += 1;
        }
      }
      progress.state = 'finished';
    } catch (error) {
      progress.state = 'interrupted';
      if (!(error instanceof ReaderUnreachableError)) {
        this.logger.error(error);
      }
    }
  }

  private async bring(
    owner: string,
    address: string,
    file: ReaderFile,
  ): Promise<Outcome> {
    const content =
      file.size <= LARGEST_BOOK
        ? await this.device.download(address, file)
        : null;
    if (!content) {
      return 'refused';
    }
    try {
      const { title } = this.epub.read(content);
      const books = await this.shelf(owner);
      const hash = hashIn(content);
      if (books.some(({ data }) => data.file?.hash === hash)) {
        return 'known';
      }
      const position = await this.positions.find(owner, documentIdIn(content));
      const waiting = books.filter(({ data }) => !data.file);
      const book =
        waiting.find(({ id }) => id === position?.bookId) ??
        byTitle(title, waiting);
      await this.saveFile.execute({
        owner,
        id: book?.id ?? randomUUID(),
        content,
      });
      return 'added';
    } catch (error) {
      if (error instanceof InvalidBookError) {
        return 'refused';
      }
      throw error;
    }
  }

  private shelf(owner: string): Promise<ShelvedBook[]> {
    return this.records.exclusively(owner, booksIn);
  }
}

function missingFrom(
  books: readonly ShelvedBook[],
  files: readonly ReaderFile[],
): ReaderFile[] {
  const onShelf = countOf(books.map(({ data }) => data.file?.size));
  const onReader = countOf(files.map(({ size }) => size));
  return files.filter(
    ({ size }) => onReader.get(size)! > (onShelf.get(size) ?? 0),
  );
}

function countOf<T>(values: readonly T[]): Map<T, number> {
  const counts = new Map<T, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return counts;
}
