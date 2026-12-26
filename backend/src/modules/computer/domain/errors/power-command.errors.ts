import { DomainError } from '../../../../shared/domain/errors/domain-error.js';

export class CommandInProgressError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'command_in_progress';

  constructor() {
    super('Another command is still in progress');
  }
}

export class ComputerAlreadyOnError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'computer_already_on';

  constructor() {
    super('The computer is already on');
  }
}

export class ComputerOfflineError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'computer_offline';

  constructor() {
    super('The computer is off or not answering');
  }
}

export class CommandNotFoundError extends DomainError {
  readonly kind = 'not_found';
  readonly code = 'command_not_found';

  constructor() {
    super('The command does not exist or already ended');
  }
}
