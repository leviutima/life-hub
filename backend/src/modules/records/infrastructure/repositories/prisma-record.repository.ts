import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import type {
  RecordData,
  RecordKey,
  StoredRecord,
} from '../../domain/entities/record.entity.js';
import {
  type OwnedRecords,
  RecordRepository,
} from '../../domain/repositories/record.repository.js';

type RecordRow = Prisma.RecordGetPayload<object>;

@Injectable()
export class PrismaRecordRepository extends RecordRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  exclusively<T>(
    owner: string,
    work: (records: OwnedRecords) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`records:${owner}`}, 0))`;
      return work(new PrismaOwnedRecords(tx, owner));
    });
  }
}

class PrismaOwnedRecords implements OwnedRecords {
  constructor(
    private readonly tx: Prisma.TransactionClient,
    private readonly owner: string,
  ) {}

  async lastVersion(): Promise<number> {
    const { _max } = await this.tx.record.aggregate({
      where: { owner: this.owner },
      _max: { version: true },
    });
    return _max.version ?? 0;
  }

  async find(keys: readonly RecordKey[]): Promise<StoredRecord[]> {
    if (keys.length === 0) {
      return [];
    }
    const rows = await this.tx.record.findMany({
      where: {
        owner: this.owner,
        OR: keys.map(({ kind, id }) => ({ kind, id })),
      },
    });
    return rows.map(toStoredRecord);
  }

  async existing(kinds: readonly string[]): Promise<StoredRecord[]> {
    const rows = await this.tx.record.findMany({
      where: {
        owner: this.owner,
        kind: { in: [...kinds] },
        data: { not: Prisma.AnyNull },
      },
    });
    return rows.map(toStoredRecord);
  }

  async save(records: readonly StoredRecord[]): Promise<void> {
    const { owner } = this;
    for (const { kind, id, data, editedAt, version } of records) {
      const values = {
        data: data === null ? Prisma.DbNull : (data as Prisma.InputJsonObject),
        editedAt,
        version,
      };
      await this.tx.record.upsert({
        where: { owner_kind_id: { owner, kind, id } },
        create: { owner, kind, id, ...values },
        update: values,
      });
    }
  }

  async after(version: number, limit: number): Promise<StoredRecord[]> {
    const rows = await this.tx.record.findMany({
      where: { owner: this.owner, version: { gt: version } },
      orderBy: { version: 'asc' },
      take: limit,
    });
    return rows.map(toStoredRecord);
  }
}

function toStoredRecord({
  kind,
  id,
  data,
  editedAt,
  version,
}: RecordRow): StoredRecord {
  return { kind, id, data: data as RecordData | null, editedAt, version };
}
