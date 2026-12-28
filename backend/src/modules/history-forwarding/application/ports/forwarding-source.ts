import type { StoredRecord } from '../../../records/domain/entities/record.entity.js';
import type { StoredMeasurement } from '../../../server/domain/measurement.js';
import type {
  ComputerChange,
  ComputerWatch,
} from '../../domain/computer-watch.js';
import type { HistoryEvent } from '../../domain/history.js';

export interface MeasuredMinute {
  minute: Date;
  stored: StoredMeasurement | null;
}

export abstract class ForwardingSource {
  abstract computerWatch(): Promise<ComputerWatch | null>;
  abstract saveComputerChange(change: ComputerChange): Promise<void>;
  abstract outgoingEvents(limit: number): Promise<HistoryEvent[]>;
  abstract deleteOutgoing(ids: readonly string[]): Promise<void>;
  abstract recordVersion(owner: string): Promise<number>;
  abstract saveRecordVersion(owner: string, version: number): Promise<void>;
  abstract lastRecordVersion(owner: string): Promise<number>;
  abstract recordsAfter(
    owner: string,
    version: number,
    limit: number,
  ): Promise<StoredRecord[]>;
  abstract measuredAfterLast(
    before: Date,
    limit: number,
  ): Promise<MeasuredMinute[]>;
  abstract saveMeasuredMinute(minute: Date): Promise<void>;
}
