import type { PowerCommand } from '../entities/power-command.entity.js';
import type { PowerAction } from '../power-action.js';

export interface CreatePowerCommand {
  action: PowerAction;
  requestedBy: string;
  requestedAt: Date;
  expiresAt: Date;
}

export abstract class PowerCommandRepository {
  abstract createUnlessActive(
    data: CreatePowerCommand,
  ): Promise<PowerCommand | null>;
  abstract findById(id: string): Promise<PowerCommand | null>;
  abstract recent(limit: number): Promise<PowerCommand[]>;
  abstract deliverNext(
    actions: readonly PowerAction[],
    now: Date,
  ): Promise<PowerCommand | null>;
  abstract cancel(id: string, now: Date): Promise<boolean>;
  abstract finish(
    id: string,
    actions: readonly PowerAction[],
    succeeded: boolean,
    now: Date,
  ): Promise<boolean>;
}
