import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import {
  measurementSchema,
  type StoredMeasurement,
} from '../../domain/measurement.js';
import { MeasurementRepository } from '../../domain/repositories/measurement.repository.js';

interface MeasurementRow {
  measuredAt: Date;
  data: unknown;
}

@Injectable()
export class PrismaMeasurementRepository extends MeasurementRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async save(
    minute: Date,
    { measuredAt, measurement }: StoredMeasurement,
  ): Promise<void> {
    await this.prisma.serverMeasurement.upsert({
      where: { minute },
      create: { minute, measuredAt, data: measurement },
      update: { measuredAt, data: measurement },
    });
  }

  async since(start: Date): Promise<StoredMeasurement[]> {
    const rows = await this.prisma.serverMeasurement.findMany({
      where: { minute: { gte: start } },
      orderBy: { minute: 'asc' },
    });
    return rows.flatMap((row) => toStored(row) ?? []);
  }

  async latest(): Promise<StoredMeasurement | null> {
    const row = await this.prisma.serverMeasurement.findFirst({
      orderBy: { minute: 'desc' },
    });
    return row && toStored(row);
  }

  async deleteBefore(limit: Date): Promise<void> {
    await this.prisma.serverMeasurement.deleteMany({
      where: { minute: { lt: limit } },
    });
  }
}

function toStored({
  measuredAt,
  data,
}: MeasurementRow): StoredMeasurement | null {
  const parsed = measurementSchema.safeParse(data);
  return parsed.success ? { measuredAt, measurement: parsed.data } : null;
}
