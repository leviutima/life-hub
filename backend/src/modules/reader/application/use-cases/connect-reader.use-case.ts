import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../../../../shared/application/time/clock.js';
import type { Env } from '../../../../shared/infrastructure/config/env.schema.js';
import { ReaderUnavailableError } from '../../domain/errors.js';
import { ReaderAccessRepository } from '../../domain/repositories/reader-access.repository.js';
import { ReaderDevice } from '../ports/reader-device.js';
import { createSecret, hashOf } from '../reader-secret.js';

const USERNAME = 'leitor';

@Injectable()
export class ConnectReaderUseCase {
  constructor(
    private readonly device: ReaderDevice,
    private readonly access: ReaderAccessRepository,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async execute(owner: string, address: string): Promise<void> {
    const url = this.config.get('LIFEHUB_READER_URL', { infer: true });
    if (!url) {
      throw new ReaderUnavailableError();
    }
    const password = createSecret();
    await this.device.setUp(address, {
      url: `${url.replace(/\/+$/, '')}/reader`,
      username: USERNAME,
      password,
    });
    await this.access.save(owner, hashOf(password), this.clock.now());
  }
}
