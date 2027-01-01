import { Injectable } from '@nestjs/common';
import { BookFileNotFoundError } from '../../domain/errors.js';
import {
  type BookFileKind,
  BookFiles,
  type StoredFile,
} from '../ports/book-files.js';

@Injectable()
export class GetBookFileUseCase {
  constructor(private readonly files: BookFiles) {}

  async execute(
    owner: string,
    id: string,
    kind: BookFileKind,
  ): Promise<StoredFile> {
    const file = await this.files.find(owner, id, kind);
    if (!file) {
      throw new BookFileNotFoundError();
    }
    return file;
  }
}
