import { Injectable } from '@nestjs/common';
import { BookFiles } from '../ports/book-files.js';

@Injectable()
export class RemoveBookFileUseCase {
  constructor(private readonly files: BookFiles) {}

  execute(owner: string, id: string): Promise<void> {
    return this.files.remove(owner, id);
  }
}
