import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { StoredMeasurement } from '../../domain/measurement.js';
import { MeasurementRepository } from '../../domain/repositories/measurement.repository.js';

@Injectable()
export class GetServerHistoryUseCase {
  constructor(
    private readonly measurements: MeasurementRepository,
    private readonly clock: Clock,
  ) {}

  execute(hours: number): Promise<StoredMeasurement[]> {
    return this.measurements.since(
      new Date(this.clock.now().getTime() - hours * 3_600_000),
    );
  }
}
