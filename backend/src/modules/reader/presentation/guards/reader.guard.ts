import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { RecognizeReaderUseCase } from '../../application/use-cases/recognize-reader.use-case.js';

export interface ReaderRequest extends Request {
  readerOwner?: string;
}

@Injectable()
export class ReaderGuard implements CanActivate {
  constructor(private readonly recognize: RecognizeReaderUseCase) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<ReaderRequest>();
    const password = passwordIn(request.headers.authorization);
    const owner = password && (await this.recognize.execute(password));
    if (!owner) {
      http
        .getResponse<Response>()
        .setHeader('WWW-Authenticate', 'Basic realm="Life Hub"');
      throw new UnauthorizedException({
        statusCode: 401,
        error: 'unauthorized',
        message: 'This e-reader is not connected',
      });
    }
    request.readerOwner = owner;
    return true;
  }
}

function passwordIn(header = ''): string | null {
  const encoded = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(header)?.[1];
  const [, password] = /^[^:]*:(.+)$/.exec(
    Buffer.from(encoded ?? '', 'base64').toString(),
  ) ?? [null, null];
  return password ?? null;
}
