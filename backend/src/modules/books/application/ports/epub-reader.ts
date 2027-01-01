import type { Epub } from '../../domain/epub.js';

export abstract class EpubReader {
  abstract read(content: Uint8Array): Epub;
}
