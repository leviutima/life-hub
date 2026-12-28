import type { Measurement } from '../../server/domain/measurement.js';
import { toMeasurements } from './server-measurements.js';

const minute = new Date('2026-12-28T12:00:00Z');
const measurement: Measurement = {
  hostname: 'server',
  uptimeSeconds: 10,
  cpuPercent: 0,
  load: 0.5,
  memory: { usedBytes: 25, totalBytes: 100 },
  disk: { usedBytes: 5, totalBytes: 0 },
  network: { receivedPerSecond: 1, sentPerSecond: 2 },
  temperatureCelsius: null,
  battery: { percent: 80, charging: false },
  lastBackupAt: '2026-12-28T06:00:00Z',
  applications: [
    {
      name: 'shop',
      version: null,
      services: [
        { name: 'web', state: 'running', memoryBytes: 7 },
        { name: 'db', state: 'stopped', memoryBytes: null },
      ],
    },
  ],
};

describe('toMeasurements', () => {
  it('sends what was measured and leaves out what was not', () => {
    const found = toMeasurements({ measuredAt: minute, measurement }, minute);
    const values = Object.fromEntries(
      found.map(({ name, label, value }) => [`${name} ${label}`.trim(), value]),
    );
    expect(values).toEqual({
      'cpu.used': 0,
      'memory.used': 25,
      'system.load': 0.5,
      'network.received': 1,
      'network.sent': 2,
      'battery.level': 80,
      'battery.charging': 0,
      'backup.age': 6,
      'application.running shop/web': 1,
      'application.memory shop/web': 7,
      'application.running shop/db': 0,
    });
    expect(found.every(({ at }) => at === minute)).toBe(true);
  });

  it('leaves out a battery and a backup that do not exist', () => {
    const names = toMeasurements(
      {
        measuredAt: minute,
        measurement: { ...measurement, battery: null, lastBackupAt: null },
      },
      minute,
    ).map(({ name }) => name);
    expect(names).not.toContain('battery.level');
    expect(names).not.toContain('battery.charging');
    expect(names).not.toContain('backup.age');
  });
});
