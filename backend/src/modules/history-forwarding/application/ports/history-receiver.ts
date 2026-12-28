import type { HistoryEvent, HistoryMeasurement } from '../../domain/history.js';

export const BATCH_SIZE = 500;

export abstract class HistoryReceiver {
  abstract sendEvents(events: readonly HistoryEvent[]): Promise<void>;
  abstract sendMeasurements(
    measurements: readonly HistoryMeasurement[],
  ): Promise<void>;
}
