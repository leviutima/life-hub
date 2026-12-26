import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { CommandNotFoundError } from '../../domain/errors/power-command.errors.js';
import { PowerCommandRepository } from '../../domain/repositories/power-command.repository.js';

@Injectable()
export class CancelPowerCommandUseCase {
  constructor(
    private readonly commands: PowerCommandRepository,
    private readonly clock: Clock,
  ) {}

  async execute(id: string): Promise<void> {
    if (!(await this.commands.cancel(id, this.clock.now()))) {
      throw new CommandNotFoundError();
    }
  }
}
