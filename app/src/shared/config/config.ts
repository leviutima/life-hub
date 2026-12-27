import Constants from 'expo-constants';
import { z } from 'zod';

const addressesSchema = z.object({
  lifeHubUrl: z.url(),
  issuer: z.url(),
});

export const config = {
  ...addressesSchema.parse(Constants.expoConfig?.extra),
  clientId: 'life-hub-app',
  redirectUri: 'lifehub://callback',
  powerRole: 'admin-hub',
};
