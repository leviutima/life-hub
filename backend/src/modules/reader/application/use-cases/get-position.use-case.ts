import { Injectable } from '@nestjs/common';
import { PositionNotFoundError } from '../../domain/errors.js';
import type { ReaderPosition } from '../../domain/position.js';
import { ReaderPositionRepository } from '../../domain/repositories/reader-position.repository.js';

@Injectable()
export class GetPositionUseCase {
  constructor(private readonly positions: ReaderPositionRepository) {}

  async execute(owner: string, document: string): Promise<ReaderPosition> {
    const position = await this.positions.find(owner, document);
    if (!position) {
      throw new PositionNotFoundError();
    }
    return position;
  }
}
