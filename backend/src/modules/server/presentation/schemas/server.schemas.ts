import { z } from 'zod';
import type { ServerState } from '../../application/use-cases/get-server.use-case.js';
import { HISTORY_HOURS } from '../../application/use-cases/record-measurement.use-case.js';
import {
  measurementSchema,
  type StoredMeasurement,
} from '../../domain/measurement.js';

export const historyQuerySchema = z.object({
  hours: z.coerce.number().int().min(1).max(HISTORY_HOURS).default(1),
});

export type HistoryQuery = z.infer<typeof historyQuerySchema>;

export const serverResponseSchema = z.object({
  fresh: z.boolean(),
  measuredAt: z.iso.datetime().nullable(),
  measurement: measurementSchema.nullable(),
});

export type ServerResponse = z.infer<typeof serverResponseSchema>;

export const historyPointSchema = z.object({
  at: z.iso.datetime(),
  cpuPercent: z.number(),
  memoryPercent: z.number(),
  temperatureCelsius: z.number().nullable(),
});

export type HistoryPoint = z.infer<typeof historyPointSchema>;

export function toServerResponse({
  fresh,
  latest,
}: ServerState): ServerResponse {
  return {
    fresh,
    measuredAt: latest?.measuredAt.toISOString() ?? null,
    measurement: latest?.measurement ?? null,
  };
}

export function toHistoryPoint({
  measuredAt,
  measurement: { cpuPercent, memory, temperatureCelsius },
}: StoredMeasurement): HistoryPoint {
  return {
    at: measuredAt.toISOString(),
    cpuPercent,
    memoryPercent:
      memory.totalBytes === 0
        ? 0
        : (memory.usedBytes / memory.totalBytes) * 100,
    temperatureCelsius,
  };
}
