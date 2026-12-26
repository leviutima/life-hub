import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { ComputerPresenceRepository } from '../../domain/repositories/computer-presence.repository.js';

export interface RecordPresenceInput {
  name: string;
  uptimeSeconds: number;
}

@Injectable()
export class RecordPresenceUseCase {
  constructor(
    private readonly presence: ComputerPresenceRepository,
    private readonly clock: Clock,
  ) {}

  execute({ name, uptimeSeconds }: RecordPresenceInput): Promise<void> {
    const now = this.clock.now();
    return this.presence.save({
      name,
      lastSeenAt: now,
      bootedAt: new Date(now.getTime() - uptimeSeconds * 1000),
    });
  }
}
