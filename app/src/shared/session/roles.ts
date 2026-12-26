import { z } from 'zod';

const claimsSchema = z.object({
  realm_access: z.object({ roles: z.array(z.string()) }).optional(),
});

export function rolesOf(accessToken: string): string[] {
  try {
    const payload = accessToken
      .split('.')[1]!
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, '=');
    const claims = claimsSchema.parse(JSON.parse(atob(padded)));
    return claims.realm_access?.roles ?? [];
  } catch {
    return [];
  }
}
