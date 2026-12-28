import type { StoredMeasurement } from '../../server/domain/measurement.js';
import type { HistoryMeasurement } from './history.js';
import type { MeasurementName } from './registration.js';

const HOUR_MS = 3_600_000;
const LABEL_LIMIT = 100;

export function toMeasurements(
  { measuredAt, measurement }: StoredMeasurement,
  minute: Date,
): HistoryMeasurement[] {
  const found: HistoryMeasurement[] = [];
  const add = (
    name: MeasurementName,
    value: number | '' | null | undefined,
    label = '',
  ) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      found.push({
        name,
        value,
        label: label.slice(0, LABEL_LIMIT),
        at: minute,
      });
    }
  };
  const share = ({
    usedBytes,
    totalBytes,
  }: {
    usedBytes: number;
    totalBytes: number;
  }) => (totalBytes > 0 ? (usedBytes / totalBytes) * 100 : null);

  const { memory, disk, network, battery, lastBackupAt } = measurement;
  add('cpu.used', measurement.cpuPercent);
  add('memory.used', share(memory));
  add('disk.used', share(disk));
  add('system.load', measurement.load);
  add('network.received', network.receivedPerSecond);
  add('network.sent', network.sentPerSecond);
  add('temperature', measurement.temperatureCelsius);
  add('battery.level', battery?.percent);
  add('battery.charging', battery && Number(battery.charging));
  add(
    'backup.age',
    lastBackupAt &&
      (measuredAt.getTime() - new Date(lastBackupAt).getTime()) / HOUR_MS,
  );
  for (const application of measurement.applications) {
    for (const service of application.services) {
      const label = `${application.name}/${service.name}`;
      add('application.running', Number(service.state === 'running'), label);
      add('application.memory', service.memoryBytes, label);
    }
  }
  return found;
}
