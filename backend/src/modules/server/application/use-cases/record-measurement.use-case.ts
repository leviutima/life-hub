import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { Measurement } from '../../domain/measurement.js';
import { MeasurementRepository } from '../../domain/repositories/measurement.repository.js';

const MINUTE_MS = 60_000;
export const HISTORY_HOURS = 24;

@Injectable()
export class RecordMeasurementUseCase {
  private cleanedMinute = 0;

  constructor(
    private readonly measurements: MeasurementRepository,
    private readonly clock: Clock,
  ) {}

  async execute(measurement: Measurement): Promise<void> {
    const now = this.clock.now();
    const minute = Math.floor(now.getTime() / MINUTE_MS) * MINUTE_MS;
    await this.measurements.save(new Date(minute), {
      measuredAt: now,
      measurement,
    });
    if (minute !== this.cleanedMinute) {
      this.cleanedMinute = minute;
      await this.measurements.deleteBefore(
        new Date(now.getTime() - HISTORY_HOURS * 60 * MINUTE_MS),
      );
    }
  }
}
