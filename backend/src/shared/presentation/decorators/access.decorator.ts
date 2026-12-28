import { SetMetadata } from '@nestjs/common';

export type AccessLevel =
  'public' | 'user' | 'power' | 'pc' | 'server' | 'assistant';

export const ACCESS_KEY = 'lifehub:access';

export const Access = (level: AccessLevel) => SetMetadata(ACCESS_KEY, level);
