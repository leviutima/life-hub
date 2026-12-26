import type { StoredMeasurement } from '../measurement.js';

export abstract class MeasurementRepository {
  abstract save(minute: Date, stored: StoredMeasurement): Promise<void>;
  abstract since(start: Date): Promise<StoredMeasurement[]>;
  abstract latest(): Promise<StoredMeasurement | null>;
  abstract deleteBefore(limit: Date): Promise<void>;
}
