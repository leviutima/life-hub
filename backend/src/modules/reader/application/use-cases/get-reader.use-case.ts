import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../shared/infrastructure/config/env.schema.js';
import {
  type ReaderAccess,
  ReaderAccessRepository,
} from '../../domain/repositories/reader-access.repository.js';

export interface Reader {
  available: boolean;
  access: ReaderAccess | null;
}

@Injectable()
export class GetReaderUseCase {
  constructor(
    private readonly access: ReaderAccessRepository,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async execute(owner: string): Promise<Reader> {
    return {
      available:
        this.config.get('LIFEHUB_READER_URL', { infer: true }) !== undefined,
      access: await this.access.find(owner),
    };
  }
}
