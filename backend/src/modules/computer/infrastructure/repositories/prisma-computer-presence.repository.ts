import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import {
  ComputerPresence,
  type ComputerPresenceProps,
} from '../../domain/entities/computer-presence.entity.js';
import { ComputerPresenceRepository } from '../../domain/repositories/computer-presence.repository.js';

const ONLY_COMPUTER = 1;

@Injectable()
export class PrismaComputerPresenceRepository extends ComputerPresenceRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async find(): Promise<ComputerPresence | null> {
    const row = await this.prisma.computerPresence.findUnique({
      where: { id: ONLY_COMPUTER },
    });
    return row && new ComputerPresence(row);
  }

  async save({
    name,
    lastSeenAt,
    bootedAt,
  }: ComputerPresenceProps): Promise<void> {
    const data = { name, lastSeenAt, bootedAt };
    await this.prisma.computerPresence.upsert({
      where: { id: ONLY_COMPUTER },
      create: { id: ONLY_COMPUTER, ...data },
      update: data,
    });
  }
}
