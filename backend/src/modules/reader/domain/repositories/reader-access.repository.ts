export interface ReaderAccess {
  connectedAt: Date;
  seenAt: Date | null;
}

export abstract class ReaderAccessRepository {
  abstract find(owner: string): Promise<ReaderAccess | null>;
  abstract save(
    owner: string,
    secretHash: string,
    connectedAt: Date,
  ): Promise<void>;
  abstract seen(secretHash: string, at: Date): Promise<string | null>;
  abstract remove(owner: string): Promise<void>;
}
