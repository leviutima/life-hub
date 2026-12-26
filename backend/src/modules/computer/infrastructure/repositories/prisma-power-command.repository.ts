import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import {
  COMMAND_EXECUTION_SECONDS,
  PowerCommand,
} from '../../domain/entities/power-command.entity.js';
import type { PowerAction } from '../../domain/power-action.js';
import {
  CreatePowerCommand,
  PowerCommandRepository,
} from '../../domain/repositories/power-command.repository.js';

const CREATION_LOCK = 7_301;

@Injectable()
export class PrismaPowerCommandRepository extends PowerCommandRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  createUnlessActive(data: CreatePowerCommand): Promise<PowerCommand | null> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${CREATION_LOCK}::bigint)`;
      const active = await tx.powerCommand.findFirst({
        where: activeAt(data.requestedAt),
      });
      return active
        ? null
        : new PowerCommand(await tx.powerCommand.create({ data }));
    });
  }

  async findById(id: string): Promise<PowerCommand | null> {
    const row = await this.prisma.powerCommand.findUnique({ where: { id } });
    return row && new PowerCommand(row);
  }

  async recent(limit: number): Promise<PowerCommand[]> {
    const rows = await this.prisma.powerCommand.findMany({
      orderBy: { requestedAt: 'desc' },
      take: limit,
    });
    return rows.map((row) => new PowerCommand(row));
  }

  async deliverNext(
    actions: readonly PowerAction[],
    now: Date,
  ): Promise<PowerCommand | null> {
    const pending: Prisma.PowerCommandWhereInput = {
      status: 'PENDING',
      action: { in: [...actions] },
      expiresAt: { gt: now },
    };
    const next = await this.prisma.powerCommand.findFirst({
      where: pending,
      orderBy: { requestedAt: 'asc' },
    });
    if (!next) {
      return null;
    }
    const [delivered] = await this.prisma.powerCommand.updateManyAndReturn({
      where: { ...pending, id: next.id },
      data: { status: 'DELIVERED', deliveredAt: now },
    });
    return delivered ? new PowerCommand(delivered) : null;
  }

  async cancel(id: string, now: Date): Promise<boolean> {
    const { count } = await this.prisma.powerCommand.updateMany({
      where: { AND: [{ id }, activeAt(now)] },
      data: { status: 'CANCELED', finishedAt: now },
    });
    return count === 1;
  }

  async finish(
    id: string,
    actions: readonly PowerAction[],
    succeeded: boolean,
    now: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.powerCommand.updateMany({
      where: { id, action: { in: [...actions] }, status: 'DELIVERED' },
      data: { status: succeeded ? 'DONE' : 'FAILED', finishedAt: now },
    });
    return count === 1;
  }
}

function activeAt(now: Date): Prisma.PowerCommandWhereInput {
  return {
    OR: [
      { status: 'PENDING', expiresAt: { gt: now } },
      {
        status: 'DELIVERED',
        deliveredAt: {
          gt: new Date(now.getTime() - COMMAND_EXECUTION_SECONDS * 1000),
        },
      },
    ],
  };
}
