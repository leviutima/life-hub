import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { PowerCommand } from '../../domain/entities/power-command.entity.js';
import { actionsOf, type PowerAgent } from '../../domain/power-action.js';
import { PowerCommandRepository } from '../../domain/repositories/power-command.repository.js';

export interface PollCommandsInput {
  agent: PowerAgent;
  runningCommandId?: string;
}

export interface PolledCommands {
  command: PowerCommand | null;
  canceled: boolean;
}

@Injectable()
export class PollCommandsUseCase {
  constructor(
    private readonly commands: PowerCommandRepository,
    private readonly clock: Clock,
  ) {}

  async execute({
    agent,
    runningCommandId,
  }: PollCommandsInput): Promise<PolledCommands> {
    const now = this.clock.now();
    if (runningCommandId !== undefined) {
      const running = await this.commands.findById(runningCommandId);
      return {
        command: null,
        canceled: running?.statusAt(now) !== 'DELIVERED',
      };
    }
    return {
      command: await this.commands.deliverNext(actionsOf(agent), now),
      canceled: false,
    };
  }
}
