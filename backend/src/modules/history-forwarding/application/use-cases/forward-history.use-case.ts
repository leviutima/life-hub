import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { Env } from '../../../../shared/infrastructure/config/env.schema.js';
import { ComputerPresenceRepository } from '../../../computer/domain/repositories/computer-presence.repository.js';
import { computerChange } from '../../domain/computer-watch.js';
import { toEvents } from '../../domain/record-events.js';
import { toMeasurements } from '../../domain/server-measurements.js';
import { ForwardingSource } from '../ports/forwarding-source.js';
import { BATCH_SIZE, HistoryReceiver } from '../ports/history-receiver.js';

const MINUTE_MS = 60_000;
const RECORDS_PER_PAGE = 150;
const MINUTES_PER_PAGE = 20;

@Injectable()
export class ForwardHistoryUseCase {
  constructor(
    private readonly source: ForwardingSource,
    private readonly receiver: HistoryReceiver,
    private readonly presence: ComputerPresenceRepository,
    private readonly config: ConfigService<Env, true>,
    private readonly clock: Clock,
  ) {}

  async execute(stopped = () => false): Promise<void> {
    await this.watchComputer();
    while (!stopped() && (await this.forwardOutgoing()));
    while (!stopped() && (await this.forwardRecords()));
    while (!stopped() && (await this.forwardMeasurements()));
  }

  private async watchComputer(): Promise<void> {
    const presence = await this.presence.find();
    const change =
      presence &&
      computerChange(
        await this.source.computerWatch(),
        presence,
        this.clock.now(),
      );
    if (change) {
      await this.source.saveComputerChange(change);
    }
  }

  private async forwardOutgoing(): Promise<boolean> {
    const events = await this.source.outgoingEvents(BATCH_SIZE);
    if (events.length === 0) {
      return false;
    }
    await this.receiver.sendEvents(events);
    await this.source.deleteOutgoing(events.map(({ id }) => id));
    return events.length === BATCH_SIZE;
  }

  private async forwardRecords(): Promise<boolean> {
    const owner = this.config.get('LIFEHUB_ASSISTANT_OWNER', { infer: true });
    if (!owner) {
      return false;
    }
    const saved = await this.source.recordVersion(owner);
    const restored = saved > (await this.source.lastRecordVersion(owner));
    const records = await this.source.recordsAfter(
      owner,
      restored ? 0 : saved,
      RECORDS_PER_PAGE,
    );
    const last = records.at(-1);
    if (!last) {
      return false;
    }
    const now = this.clock.now();
    const events = records.flatMap((record) => toEvents(record, now));
    if (events.length > 0) {
      await this.receiver.sendEvents(events);
    }
    await this.source.saveRecordVersion(owner, last.version);
    return records.length === RECORDS_PER_PAGE;
  }

  private async forwardMeasurements(): Promise<boolean> {
    const now = this.clock.now().getTime();
    const minutes = await this.source.measuredAfterLast(
      new Date(now - (now % MINUTE_MS)),
      MINUTES_PER_PAGE,
    );
    const last = minutes.at(-1);
    if (!last) {
      return false;
    }
    const measurements = minutes.flatMap(({ minute, stored }) =>
      stored ? toMeasurements(stored, minute) : [],
    );
    for (let sent = 0; sent < measurements.length; sent += BATCH_SIZE) {
      await this.receiver.sendMeasurements(
        measurements.slice(sent, sent + BATCH_SIZE),
      );
    }
    await this.source.saveMeasuredMinute(last.minute);
    return minutes.length === MINUTES_PER_PAGE;
  }
}
