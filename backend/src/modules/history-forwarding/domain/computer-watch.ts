import type { ComputerPresence } from '../../computer/domain/entities/computer-presence.entity.js';
import type { HistoryEvent } from './history.js';
import type { HistoryEventType } from './registration.js';

const SILENCE_MS = 60_000;
const SAME_BOOT_MS = 60_000;

export interface ComputerWatch {
  on: boolean;
  bootedAt: number;
}

export interface ComputerChange {
  watch: ComputerWatch;
  event: HistoryEvent;
}

export function computerChange(
  before: ComputerWatch | null,
  { name, lastSeenAt, bootedAt }: ComputerPresence,
  now: Date,
): ComputerChange | null {
  const on = now.getTime() - lastSeenAt.getTime() < SILENCE_MS;
  const newBoot =
    !before || Math.abs(bootedAt.getTime() - before.bootedAt) > SAME_BOOT_MS;
  if (on ? before?.on && !newBoot : !before?.on) {
    return null;
  }
  const type: HistoryEventType = on ? 'computer.on' : 'computer.off';
  const at = on && newBoot ? bootedAt : lastSeenAt;
  return {
    watch: {
      on,
      bootedAt: newBoot ? bootedAt.getTime() : before.bootedAt,
    },
    event: { id: `${type}:${at.getTime()}`, type, at, data: { name } },
  };
}
