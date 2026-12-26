import { z } from 'zod';

const usageSchema = z.object({ usedBytes: z.number(), totalBytes: z.number() });

export const measurementSchema = z.object({
  hostname: z.string(),
  uptimeSeconds: z.number(),
  cpuPercent: z.number(),
  load: z.number(),
  memory: usageSchema,
  disk: usageSchema,
  network: z.object({
    receivedPerSecond: z.number(),
    sentPerSecond: z.number(),
  }),
  temperatureCelsius: z.number().nullable(),
  battery: z.object({ percent: z.number(), charging: z.boolean() }).nullable(),
  lastBackupAt: z.string().nullable(),
  applications: z.array(
    z.object({
      name: z.string(),
      version: z.string().nullable(),
      services: z.array(
        z.object({
          name: z.string(),
          state: z.enum(['running', 'starting', 'unhealthy', 'stopped']),
          memoryBytes: z.number().nullable(),
        }),
      ),
    }),
  ),
});

export const serverSchema = z.object({
  fresh: z.boolean(),
  measuredAt: z.string().nullable(),
  measurement: measurementSchema.nullable(),
});

export const historySchema = z.array(
  z.object({
    at: z.string(),
    cpuPercent: z.number(),
    memoryPercent: z.number(),
    temperatureCelsius: z.number().nullable(),
  }),
);

export type Measurement = z.infer<typeof measurementSchema>;
export type Application = Measurement['applications'][number];
export type Service = Application['services'][number];
export type Server = z.infer<typeof serverSchema>;
export type History = z.infer<typeof historySchema>;
