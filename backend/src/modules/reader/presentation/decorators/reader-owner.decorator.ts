import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { ReaderRequest } from '../guards/reader.guard.js';

export const ReaderOwner = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const { readerOwner } = context.switchToHttp().getRequest<ReaderRequest>();
    if (!readerOwner) {
      throw new UnauthorizedException();
    }
    return readerOwner;
  },
);
