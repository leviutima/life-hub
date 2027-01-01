import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import {
  type ReaderAccess,
  ReaderAccessRepository,
} from '../../domain/repositories/reader-access.repository.js';

@Injectable()
export class PrismaReaderAccessRepository extends ReaderAccessRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  find(owner: string): Promise<ReaderAccess | null> {
    return this.prisma.readerAccess.findUnique({
      where: { owner },
      select: { connectedAt: true, seenAt: true },
    });
  }

  async save(
    owner: string,
    secretHash: string,
    connectedAt: Date,
  ): Promise<void> {
    const values = { secretHash, connectedAt, seenAt: null };
    await this.prisma.readerAccess.upsert({
      where: { owner },
      create: { owner, ...values },
      update: values,
    });
  }

  async seen(secretHash: string, at: Date): Promise<string | null> {
    const [access] = await this.prisma.readerAccess.updateManyAndReturn({
      where: { secretHash },
      data: { seenAt: at },
      select: { owner: true },
    });
    return access?.owner ?? null;
  }

  async remove(owner: string): Promise<void> {
    await this.prisma.readerAccess.deleteMany({ where: { owner } });
  }
}
