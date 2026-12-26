import { z } from 'zod';
import type { ComputerState } from '../../application/use-cases/get-computer.use-case.js';
import type { PolledCommands } from '../../application/use-cases/poll-commands.use-case.js';
import type { PowerCommand } from '../../domain/entities/power-command.entity.js';
import { PowerAction } from '../../domain/power-action.js';

export const requestCommandSchema = z.object({ action: z.enum(PowerAction) });

export type RequestCommandRequest = z.infer<typeof requestCommandSchema>;

export const commandIdSchema = z.uuid();

export const pcHeartbeatSchema = z.object({
  name: z.string().trim().min(1).max(100),
  uptimeSeconds: z.number().min(0).max(1_000_000_000),
  runningCommandId: z.uuid().optional(),
});

export type PcHeartbeatRequest = z.infer<typeof pcHeartbeatSchema>;

export const commandResultSchema = z.object({ succeeded: z.boolean() });

export type CommandResultRequest = z.infer<typeof commandResultSchema>;

export const commandResponseSchema = z.object({
  id: z.uuid(),
  action: z.enum(PowerAction),
  status: z.enum([
    'PENDING',
    'DELIVERED',
    'DONE',
    'FAILED',
    'CANCELED',
    'EXPIRED',
  ]),
  requestedAt: z.iso.datetime(),
  deliveredAt: z.iso.datetime().nullable(),
  finishedAt: z.iso.datetime().nullable(),
});

export type CommandResponse = z.infer<typeof commandResponseSchema>;

export const computerResponseSchema = z.object({
  online: z.boolean(),
  name: z.string().nullable(),
  lastSeenAt: z.iso.datetime().nullable(),
  bootedAt: z.iso.datetime().nullable(),
  activeCommand: commandResponseSchema.nullable(),
  recentCommands: z.array(commandResponseSchema),
});

export type ComputerResponse = z.infer<typeof computerResponseSchema>;

export const agentCommandsResponseSchema = z.object({
  command: z.object({ id: z.uuid(), action: z.enum(PowerAction) }).nullable(),
  canceled: z.boolean().meta({
    description: 'The command in runningCommandId must not go on',
  }),
});

export type AgentCommandsResponse = z.infer<typeof agentCommandsResponseSchema>;

export function toCommandResponse(
  command: PowerCommand,
  now: Date,
): CommandResponse {
  return {
    id: command.id,
    action: command.action,
    status: command.statusAt(now),
    requestedAt: command.requestedAt.toISOString(),
    deliveredAt: command.deliveredAt?.toISOString() ?? null,
    finishedAt: command.finishedAt?.toISOString() ?? null,
  };
}

export function toComputerResponse({
  online,
  presence,
  commands,
  now,
}: ComputerState): ComputerResponse {
  const active = commands.find((command) => command.isActiveAt(now));
  return {
    online,
    name: presence?.name ?? null,
    lastSeenAt: presence?.lastSeenAt.toISOString() ?? null,
    bootedAt: presence?.bootedAt.toISOString() ?? null,
    activeCommand: active ? toCommandResponse(active, now) : null,
    recentCommands: commands.map((command) => toCommandResponse(command, now)),
  };
}

export function toAgentCommands({
  command,
  canceled,
}: PolledCommands): AgentCommandsResponse {
  return {
    command: command && { id: command.id, action: command.action },
    canceled,
  };
}
