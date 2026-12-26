import type { PowerAction } from '../power-action.js';

export const COMMAND_LIFETIME_SECONDS = 60;
export const COMMAND_EXECUTION_SECONDS = 90;

export type StoredCommandStatus =
  'PENDING' | 'DELIVERED' | 'DONE' | 'FAILED' | 'CANCELED';

export type CommandStatus = StoredCommandStatus | 'EXPIRED';

export interface PowerCommandProps {
  id: string;
  action: PowerAction;
  status: StoredCommandStatus;
  requestedBy: string;
  requestedAt: Date;
  expiresAt: Date;
  deliveredAt: Date | null;
  finishedAt: Date | null;
}

export class PowerCommand {
  readonly id: string;
  readonly action: PowerAction;
  readonly requestedBy: string;
  readonly requestedAt: Date;
  readonly expiresAt: Date;
  readonly deliveredAt: Date | null;
  readonly finishedAt: Date | null;
  private readonly status: StoredCommandStatus;

  constructor(props: PowerCommandProps) {
    this.id = props.id;
    this.action = props.action;
    this.status = props.status;
    this.requestedBy = props.requestedBy;
    this.requestedAt = props.requestedAt;
    this.expiresAt = props.expiresAt;
    this.deliveredAt = props.deliveredAt;
    this.finishedAt = props.finishedAt;
  }

  statusAt(now: Date): CommandStatus {
    if (this.status === 'PENDING' && now >= this.expiresAt) {
      return 'EXPIRED';
    }
    if (
      this.status === 'DELIVERED' &&
      this.deliveredAt !== null &&
      now.getTime() >=
        this.deliveredAt.getTime() + COMMAND_EXECUTION_SECONDS * 1000
    ) {
      return 'EXPIRED';
    }
    return this.status;
  }

  isActiveAt(now: Date): boolean {
    const status = this.statusAt(now);
    return status === 'PENDING' || status === 'DELIVERED';
  }
}
