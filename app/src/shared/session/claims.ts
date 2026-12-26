import { z } from 'zod';

const claimsSchema = z.object({
  sub: z.string().min(1),
  realm_access: z.object({ roles: z.array(z.string()) }).optional(),
});

export interface Claims {
  subject: string;
  roles: string[];
}

export function claimsOf(accessToken: string): Claims {
  const payload = (accessToken.split('.')[1] ?? '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
  const { sub, realm_access } = claimsSchema.parse(JSON.parse(atob(padded)));
  return { subject: sub, roles: realm_access?.roles ?? [] };
}
