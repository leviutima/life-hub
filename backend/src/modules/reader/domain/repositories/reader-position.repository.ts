import type { ReaderPosition, StoredPosition } from '../position.js';

export abstract class ReaderPositionRepository {
  abstract find(
    owner: string,
    document: string,
  ): Promise<StoredPosition | null>;
  abstract save(
    owner: string,
    position: ReaderPosition,
    bookId: string | null,
  ): Promise<void>;
}
