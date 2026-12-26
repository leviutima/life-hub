import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { ComputerPresence } from '../../domain/entities/computer-presence.entity.js';
import type { PowerCommand } from '../../domain/entities/power-command.entity.js';
import { ComputerPresenceRepository } from '../../domain/repositories/computer-presence.repository.js';
import { PowerCommandRepository } from '../../domain/repositories/power-command.repository.js';

export const RECENT_COMMANDS = 10;

export interface ComputerState {
  online: boolean;
  presence: ComputerPresence | null;
  commands: PowerCommand[];
  now: Date;
}

@Injectable()
export class GetComputerUseCase {
  constructor(
    private readonly presence: ComputerPresenceRepository,
    private readonly commands: PowerCommandRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<ComputerState> {
    const [presence, commands] = await Promise.all([
      this.presence.find(),
      this.commands.recent(RECENT_COMMANDS),
    ]);
    const now = this.clock.now();
    return {
      online: presence?.isOnlineAt(now) ?? false,
      presence,
      commands,
      now,
    };
  }
}
