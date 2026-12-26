import { z } from 'zod';

const environmentSchema = z.object({
  lifeHubUrl: z.url(),
  issuer: z.url(),
});

export const config = {
  ...environmentSchema.parse({
    lifeHubUrl: process.env.EXPO_PUBLIC_LIFEHUB_URL,
    issuer: process.env.EXPO_PUBLIC_GATEHOUSE_ISSUER,
  }),
  clientId: 'life-hub-app',
  redirectUri: 'lifehub://callback',
  powerRole: 'admin-hub',
};
