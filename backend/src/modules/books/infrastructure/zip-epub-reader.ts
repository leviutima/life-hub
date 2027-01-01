import { posix } from 'node:path';
import { Injectable } from '@nestjs/common';
import { XMLParser } from 'fast-xml-parser';
import { strFromU8, unzipSync } from 'fflate';
import { EpubReader } from '../application/ports/epub-reader.js';
import type { Epub } from '../domain/epub.js';
import { InvalidBookError } from '../domain/errors.js';
import { imageTypeOf } from '../domain/image-type.js';

const LARGEST_ENTRY = 15 * 1024 * 1024;
const LONGEST_TEXT = 200;
const CONTAINER = 'META-INF/container.xml';

type Node = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  removeNSPrefix: true,
  parseTagValue: false,
  parseAttributeValue: false,
});

@Injectable()
export class ZipEpubReader extends EpubReader {
  read(content: Uint8Array): Epub {
    try {
      const packagePath = attribute(
        child(
          child(child(xml(content, CONTAINER), 'container'), 'rootfiles'),
          'rootfile',
        ),
        'full-path',
      );
      const book = child(xml(content, packagePath), 'package');
      const metadata = child(book, 'metadata');
      const title = text(children(metadata, 'title')[0]);
      if (!title) {
        throw new InvalidBookError();
      }
      return {
        title,
        author: children(metadata, 'creator')
          .map(text)
          .filter(Boolean)
          .join(', ')
          .slice(0, LONGEST_TEXT),
        cover: coverOf(content, packagePath, book),
      };
    } catch {
      throw new InvalidBookError();
    }
  }
}

function coverOf(
  content: Uint8Array,
  packagePath: string,
  book: Node,
): Uint8Array | null {
  const items = children(child(book, 'manifest'), 'item');
  const named = children(child(book, 'metadata'), 'meta').find(
    (meta) => attribute(meta, 'name') === 'cover',
  );
  const item =
    items.find((candidate) =>
      attribute(candidate, 'properties').split(/\s+/).includes('cover-image'),
    ) ??
    (named &&
      items.find(
        (candidate) =>
          attribute(candidate, 'id') === attribute(named, 'content'),
      ));
  if (!item) {
    return null;
  }
  try {
    const path = posix.join(
      posix.dirname(packagePath),
      decodeURIComponent(attribute(item, 'href')),
    );
    const image = entry(content, path);
    return imageTypeOf(image) ? image : null;
  } catch {
    return null;
  }
}

function entry(content: Uint8Array, name: string): Uint8Array {
  const found = unzipSync(content, {
    filter: (file) => file.name === name && file.originalSize <= LARGEST_ENTRY,
  })[name];
  if (!found) {
    throw new InvalidBookError();
  }
  return found;
}

function xml(content: Uint8Array, name: string): Node {
  return parser.parse(strFromU8(entry(content, name))) as Node;
}

function children(node: Node, name: string): Node[] {
  const value = node[name];
  const list =
    value === undefined ? [] : Array.isArray(value) ? value : [value];
  return list.map((item: unknown) =>
    typeof item === 'object' && item !== null
      ? (item as Node)
      : { '#text': item },
  );
}

const child = (node: Node, name: string): Node => children(node, name)[0] ?? {};

function attribute(node: Node, name: string): string {
  const value = node[`@${name}`];
  return typeof value === 'string' ? value : '';
}

function text(node: Node | undefined): string {
  const value = node?.['#text'];
  return typeof value === 'string'
    ? value.replace(/\s+/g, ' ').trim().slice(0, LONGEST_TEXT)
    : '';
}
