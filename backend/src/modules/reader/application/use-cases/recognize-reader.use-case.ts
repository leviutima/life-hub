import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { ReaderAccessRepository } from '../../domain/repositories/reader-access.repository.js';
import { hashOf } from '../reader-secret.js';

@Injectable()
export class RecognizeReaderUseCase {
  constructor(
    private readonly access: ReaderAccessRepository,
    private readonly clock: Clock,
  ) {}

  execute(password: string): Promise<string | null> {
    return this.access.seen(hashOf(password), this.clock.now());
  }
}
