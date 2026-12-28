import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import type { Principal } from '../../application/auth/principal.js';
import { TokenVerifier } from '../../application/auth/token-verifier.js';
import type { Env } from '../../infrastructure/config/env.schema.js';
import {
  ACCESS_KEY,
  type AccessLevel,
} from '../decorators/access.decorator.js';
import type { AuthenticatedRequest } from '../http/authenticated-request.js';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokenVerifier: TokenVerifier,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const level =
      this.reflector.getAllAndOverride<AccessLevel | undefined>(ACCESS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'user';
    if (level === 'public') {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const token = /^Bearer ([^\s]+)$/i.exec(
      request.headers.authorization ?? '',
    )?.[1];
    const principal = token ? await this.tokenVerifier.verify(token) : null;
    if (!principal) {
      http.getResponse<Response>().setHeader('WWW-Authenticate', 'Bearer');
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'unauthorized',
        message: 'The access token is missing or not valid',
      });
    }
    if (!this.allows(level, principal)) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'forbidden',
        message: 'This account may not do that',
      });
    }
    request.principal = principal;
    return true;
  }

  private allows(
    level: Exclude<AccessLevel, 'public'>,
    { clientId, roles }: Principal,
  ): boolean {
    const client = (
      key:
        | 'LIFEHUB_APP_CLIENT_ID'
        | 'LIFEHUB_PC_CLIENT_ID'
        | 'LIFEHUB_SERVER_CLIENT_ID'
        | 'LIFEHUB_ASSISTANT_CORE_CLIENT_ID',
    ) => clientId === this.config.get(key, { infer: true });

    switch (level) {
      case 'user':
        return client('LIFEHUB_APP_CLIENT_ID');
      case 'power':
        return (
          client('LIFEHUB_APP_CLIENT_ID') &&
          roles.includes(this.config.get('LIFEHUB_POWER_ROLE', { infer: true }))
        );
      case 'pc':
        return client('LIFEHUB_PC_CLIENT_ID');
      case 'server':
        return client('LIFEHUB_SERVER_CLIENT_ID');
      case 'assistant':
        return (
          client('LIFEHUB_ASSISTANT_CORE_CLIENT_ID') &&
          this.config.get('LIFEHUB_ASSISTANT_OWNER', { infer: true }) !==
            undefined
        );
    }
  }
}
