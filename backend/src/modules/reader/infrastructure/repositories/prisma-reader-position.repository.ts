import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type { ReaderPosition, StoredPosition } from '../../domain/position.js';
import { ReaderPositionRepository } from '../../domain/repositories/reader-position.repository.js';

@Injectable()
export class PrismaReaderPositionRepository extends ReaderPositionRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  find(owner: string, document: string): Promise<StoredPosition | null> {
    return this.prisma.readerPosition.findUnique({
      where: { owner_document: { owner, document } },
      omit: { owner: true },
    });
  }

  async save(
    owner: string,
    { document, ...position }: ReaderPosition,
    bookId: string | null,
  ): Promise<void> {
    const values = { ...position, bookId };
    await this.prisma.readerPosition.upsert({
      where: { owner_document: { owner, document } },
      create: { owner, document, ...values },
      update: values,
    });
  }
}
