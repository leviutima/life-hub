import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(9100),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  LIFEHUB_ISSUER: z
    .url({ protocol: /^https?$/ })
    .refine((value) => !value.endsWith('/'), 'must not end with "/"'),
  LIFEHUB_APP_CLIENT_ID: z.string().min(1).default('life-hub-app'),
  LIFEHUB_PC_CLIENT_ID: z.string().min(1).default('life-hub-pc'),
  LIFEHUB_SERVER_CLIENT_ID: z.string().min(1).default('life-hub-server'),
  LIFEHUB_POWER_ROLE: z.string().min(1).default('admin-hub'),
  LIFEHUB_PUBLIC_URL: z
    .url({ protocol: /^https?$/ })
    .refine((value) => !value.endsWith('/'), 'must not end with "/"')
    .optional(),
  LIFEHUB_UPDATE_DIR: z.string().min(1).optional(),
  LIFEHUB_UPDATE_KEY_FILE: z.string().min(1).optional(),
  LIFEHUB_RELEASES_DIR: z.string().min(1).optional(),
  LIFEHUB_SHUTDOWN_DRAIN_SECONDS: z.coerce
    .number()
    .int()
    .min(0)
    .max(60)
    .default(0),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
