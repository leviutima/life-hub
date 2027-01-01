import { DomainError } from '../../../shared/domain/errors/domain-error.js';

export class ReaderUnavailableError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'reader_unavailable';

  constructor() {
    super('This server has no address for an e-reader');
  }
}

export class ReaderUnreachableError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'reader_unreachable';

  constructor() {
    super('The e-reader did not answer at this address');
  }
}

export class PositionNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'position_not_found';

  constructor() {
    super('This document was never read here');
  }
}
