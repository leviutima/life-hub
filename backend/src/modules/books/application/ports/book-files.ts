export interface StoredFile {
  path: string;
  size: number;
}

export type BookFileKind = 'book' | 'cover';

export abstract class BookFiles {
  abstract save(
    owner: string,
    id: string,
    content: Uint8Array,
    cover: Uint8Array | null,
  ): Promise<void>;
  abstract find(
    owner: string,
    id: string,
    kind: BookFileKind,
  ): Promise<StoredFile | null>;
  abstract documentId(owner: string, id: string): Promise<string | null>;
  abstract ids(owner: string): Promise<string[]>;
  abstract remove(owner: string, id: string): Promise<void>;
}
