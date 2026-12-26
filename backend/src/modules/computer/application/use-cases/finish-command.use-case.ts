import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { CommandNotFoundError } from '../../domain/errors/power-command.errors.js';
import { actionsOf, type PowerAgent } from '../../domain/power-action.js';
import { PowerCommandRepository } from '../../domain/repositories/power-command.repository.js';

export interface FinishCommandInput {
  agent: PowerAgent;
  id: string;
  succeeded: boolean;
}

@Injectable()
export class FinishCommandUseCase {
  constructor(
    private readonly commands: PowerCommandRepository,
    private readonly clock: Clock,
  ) {}

  async execute({ agent, id, succeeded }: FinishCommandInput): Promise<void> {
    const finished = await this.commands.finish(
      id,
      actionsOf(agent),
      succeeded,
      this.clock.now(),
    );
    if (!finished) {
      throw new CommandNotFoundError();
    }
  }
}
