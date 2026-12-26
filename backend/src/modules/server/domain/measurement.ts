import { z } from 'zod';

const bytes = z.number().min(0);
const percent = z.number().min(0).max(100);

export const measurementSchema = z.object({
  hostname: z.string().min(1).max(100),
  uptimeSeconds: z.number().min(0),
  cpuPercent: percent,
  load: z.number().min(0),
  memory: z.object({ usedBytes: bytes, totalBytes: bytes }),
  disk: z.object({ usedBytes: bytes, totalBytes: bytes }),
  network: z.object({
    receivedPerSecond: bytes,
    sentPerSecond: bytes,
  }),
  temperatureCelsius: z.number().nullable(),
  battery: z.object({ percent, charging: z.boolean() }).nullable(),
  lastBackupAt: z.iso.datetime().nullable(),
  applications: z
    .array(
      z.object({
        name: z.string().min(1).max(100),
        version: z.string().max(100).nullable(),
        services: z
          .array(
            z.object({
              name: z.string().min(1).max(100),
              state: z.enum(['running', 'starting', 'unhealthy', 'stopped']),
              memoryBytes: bytes.nullable(),
            }),
          )
          .max(50),
      }),
    )
    .max(50),
});

export type Measurement = z.infer<typeof measurementSchema>;

export interface StoredMeasurement {
  measuredAt: Date;
  measurement: Measurement;
}
