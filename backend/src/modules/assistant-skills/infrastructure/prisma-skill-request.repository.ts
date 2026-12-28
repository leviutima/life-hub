import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service.js';
import {
  type SkillRequest,
  SkillRequestRepository,
  type UndoableChange,
} from '../application/skill-request.repository.js';
import type { SkillResult } from '../domain/skill.js';

const KEPT_MS = 48 * 3_600_000;

@Injectable()
export class PrismaSkillRequestRepository extends SkillRequestRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async claim(id: string, skill: string, now: Date): Promise<boolean> {
    await this.prisma.assistantRequest.deleteMany({
      where: { createdAt: { lt: new Date(now.getTime() - KEPT_MS) } },
    });
    const { count } = await this.prisma.assistantRequest.createMany({
      data: { id, skill, createdAt: now },
      skipDuplicates: true,
    });
    return count === 1;
  }

  async find(id: string): Promise<SkillRequest | null> {
    const row = await this.prisma.assistantRequest.findUnique({
      where: { id },
    });
    return (
      row && {
        result: row.result as SkillResult | null,
        changes: (row.changes ?? []) as unknown as UndoableChange[],
        undoneAt: row.undoneAt,
      }
    );
  }

  async finish(
    id: string,
    result: SkillResult,
    changes: readonly UndoableChange[],
  ): Promise<void> {
    await this.prisma.assistantRequest.update({
      where: { id },
      data: {
        result: result as unknown as Prisma.InputJsonObject,
        changes: changes as unknown as Prisma.InputJsonArray,
      },
    });
  }

  async markUndone(id: string, now: Date): Promise<void> {
    await this.prisma.assistantRequest.update({
      where: { id },
      data: { undoneAt: now },
    });
  }
}
