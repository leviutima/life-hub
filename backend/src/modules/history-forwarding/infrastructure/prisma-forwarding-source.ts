import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service.js';
import type {
  RecordData,
  StoredRecord,
} from '../../records/domain/entities/record.entity.js';
import { measurementSchema } from '../../server/domain/measurement.js';
import {
  ForwardingSource,
  type MeasuredMinute,
} from '../application/ports/forwarding-source.js';
import type {
  ComputerChange,
  ComputerWatch,
} from '../domain/computer-watch.js';
import type { HistoryEvent } from '../domain/history.js';
import { FORWARDED_KINDS } from '../domain/record-events.js';

const COMPUTER = 'computer';
const MEASUREMENTS = 'measurements';
const recordsOf = (owner: string) => `records:${owner}`;

const computerWatchSchema = z.object({ on: z.boolean(), bootedAt: z.number() });

@Injectable()
export class PrismaForwardingSource extends ForwardingSource {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async computerWatch(): Promise<ComputerWatch | null> {
    const position = await this.position(COMPUTER);
    return position ? computerWatchSchema.parse(JSON.parse(position)) : null;
  }

  async saveComputerChange({ watch, event }: ComputerChange): Promise<void> {
    await this.prisma.$transaction([
      this.savePosition(COMPUTER, JSON.stringify(watch)),
      this.prisma.outgoingEvent.createMany({
        data: [{ ...event, data: event.data as Prisma.InputJsonObject }],
        skipDuplicates: true,
      }),
    ]);
  }

  async outgoingEvents(limit: number): Promise<HistoryEvent[]> {
    const rows = await this.prisma.outgoingEvent.findMany({
      orderBy: [{ at: 'asc' }, { id: 'asc' }],
      take: limit,
    });
    return rows.map((row) => ({
      ...row,
      data: row.data as Record<string, unknown>,
    }));
  }

  async deleteOutgoing(ids: readonly string[]): Promise<void> {
    await this.prisma.outgoingEvent.deleteMany({
      where: { id: { in: [...ids] } },
    });
  }

  async recordVersion(owner: string): Promise<number> {
    return Number((await this.position(recordsOf(owner))) ?? 0);
  }

  async saveRecordVersion(owner: string, version: number): Promise<void> {
    await this.savePosition(recordsOf(owner), String(version));
  }

  async lastRecordVersion(owner: string): Promise<number> {
    const { _max } = await this.prisma.record.aggregate({
      where: { owner },
      _max: { version: true },
    });
    return _max.version ?? 0;
  }

  async recordsAfter(
    owner: string,
    version: number,
    limit: number,
  ): Promise<StoredRecord[]> {
    const rows = await this.prisma.record.findMany({
      where: {
        owner,
        version: { gt: version },
        kind: { in: [...FORWARDED_KINDS] },
      },
      orderBy: { version: 'asc' },
      take: limit,
    });
    return rows.map((row) => ({ ...row, data: row.data as RecordData | null }));
  }

  async measuredAfterLast(
    before: Date,
    limit: number,
  ): Promise<MeasuredMinute[]> {
    const position = await this.position(MEASUREMENTS);
    const rows = await this.prisma.serverMeasurement.findMany({
      where: {
        minute: { lt: before, ...(position ? { gt: new Date(position) } : {}) },
      },
      orderBy: { minute: 'asc' },
      take: limit,
    });
    return rows.map(({ minute, measuredAt, data }) => {
      const parsed = measurementSchema.safeParse(data);
      return {
        minute,
        stored: parsed.success
          ? { measuredAt, measurement: parsed.data }
          : null,
      };
    });
  }

  async saveMeasuredMinute(minute: Date): Promise<void> {
    await this.savePosition(MEASUREMENTS, minute.toISOString());
  }

  private async position(source: string): Promise<string | null> {
    const row = await this.prisma.forwardingCursor.findUnique({
      where: { source },
    });
    return row?.position ?? null;
  }

  private savePosition(source: string, position: string) {
    return this.prisma.forwardingCursor.upsert({
      where: { source },
      create: { source, position },
      update: { position },
    });
  }
}
