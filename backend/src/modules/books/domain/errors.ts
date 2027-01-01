import { DomainError } from '../../../shared/domain/errors/domain-error.js';

export class InvalidBookError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'invalid_book';

  constructor() {
    super('The file is not an EPUB');
  }
}

export class BookFilesUnavailableError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'book_files_unavailable';

  constructor() {
    super('This server does not keep the files of the books');
  }
}

export class BookFileNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'book_file_not_found';

  constructor() {
    super('This book has no such file');
  }
}
