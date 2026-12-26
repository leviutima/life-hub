import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import {
  COMMAND_LIFETIME_SECONDS,
  type PowerCommand,
} from '../../domain/entities/power-command.entity.js';
import {
  CommandInProgressError,
  ComputerAlreadyOnError,
  ComputerOfflineError,
} from '../../domain/errors/power-command.errors.js';
import { PowerAction } from '../../domain/power-action.js';
import { ComputerPresenceRepository } from '../../domain/repositories/computer-presence.repository.js';
import { PowerCommandRepository } from '../../domain/repositories/power-command.repository.js';

export interface RequestPowerCommandInput {
  action: PowerAction;
  requestedBy: string;
}

@Injectable()
export class RequestPowerCommandUseCase {
  constructor(
    private readonly commands: PowerCommandRepository,
    private readonly presence: ComputerPresenceRepository,
    private readonly clock: Clock,
  ) {}

  async execute({
    action,
    requestedBy,
  }: RequestPowerCommandInput): Promise<PowerCommand> {
    const now = this.clock.now();
    const online = (await this.presence.find())?.isOnlineAt(now) ?? false;
    if (action === PowerAction.WAKE && online) {
      throw new ComputerAlreadyOnError();
    }
    if (action !== PowerAction.WAKE && !online) {
      throw new ComputerOfflineError();
    }

    const command = await this.commands.createUnlessActive({
      action,
      requestedBy,
      requestedAt: now,
      expiresAt: new Date(now.getTime() + COMMAND_LIFETIME_SECONDS * 1000),
    });
    if (!command) {
      throw new CommandInProgressError();
    }
    return command;
  }
}
