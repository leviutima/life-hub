import { z } from 'zod';

export const commandSchema = z.object({
  id: z.string(),
  action: z.enum(['WAKE', 'SHUTDOWN', 'RESTART']),
  status: z.enum([
    'PENDING',
    'DELIVERED',
    'DONE',
    'FAILED',
    'CANCELED',
    'EXPIRED',
  ]),
  requestedAt: z.string(),
  deliveredAt: z.string().nullable(),
  finishedAt: z.string().nullable(),
});

export const computerSchema = z.object({
  online: z.boolean(),
  name: z.string().nullable(),
  lastSeenAt: z.string().nullable(),
  bootedAt: z.string().nullable(),
  activeCommand: commandSchema.nullable(),
  recentCommands: z.array(commandSchema),
});

export type Command = z.infer<typeof commandSchema>;
export type PowerAction = Command['action'];
export type Computer = z.infer<typeof computerSchema>;
