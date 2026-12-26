import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { StoredMeasurement } from '../../domain/measurement.js';
import { MeasurementRepository } from '../../domain/repositories/measurement.repository.js';

export const FRESH_SECONDS = 30;

export interface ServerState {
  fresh: boolean;
  latest: StoredMeasurement | null;
}

@Injectable()
export class GetServerUseCase {
  constructor(
    private readonly measurements: MeasurementRepository,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<ServerState> {
    const latest = await this.measurements.latest();
    return {
      latest,
      fresh:
        latest !== null &&
        this.clock.now().getTime() - latest.measuredAt.getTime() <
          FRESH_SECONDS * 1000,
    };
  }
}
