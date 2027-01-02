export const LARGEST_BOOK = 50 * 1024 * 1024;

export interface Epub {
  title: string;
  author: string;
  cover: Uint8Array | null;
}
