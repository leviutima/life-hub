import { Injectable } from '@nestjs/common';
import { ReaderAccessRepository } from '../../domain/repositories/reader-access.repository.js';

@Injectable()
export class DisconnectReaderUseCase {
  constructor(private readonly access: ReaderAccessRepository) {}

  execute(owner: string): Promise<void> {
    return this.access.remove(owner);
  }
}
