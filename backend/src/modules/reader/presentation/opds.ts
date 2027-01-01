import type { ShelvedBook } from '../application/shelf.js';

export const PAGE_SIZE = 50;
export const CATALOG_TYPE =
  'application/atom+xml;profile=opds-catalog;kind=acquisition';

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

export function catalogOf(books: readonly ShelvedBook[], page: number): string {
  const first = (page - 1) * PAGE_SIZE;
  const links = [
    ...(page > 1 ? [pageLink('previous', page - 1)] : []),
    ...(books.length > first + PAGE_SIZE ? [pageLink('next', page + 1)] : []),
  ];
  const latest = books
    .map(({ data }) => data.createdAt)
    .reduce((a, b) => (a > b ? a : b), '1970-01-01T00:00:00.000Z');
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '<id>urn:life-hub:books</id>',
    '<title>Life Hub</title>',
    `<updated>${latest}</updated>`,
    ...links,
    ...books.slice(first, first + PAGE_SIZE).map(entryOf),
    '</feed>',
  ].join('\n');
}

const pageLink = (rel: string, page: number): string =>
  `<link rel="${rel}" type="${CATALOG_TYPE}" href="/reader/opds?page=${page}"/>`;

function entryOf({ id, data }: ShelvedBook): string {
  const author = data.author
    ? `<author><name>${escaped(data.author)}</name></author>`
    : '';
  return `<entry><id>urn:life-hub:book:${id}</id><title>${escaped(data.title)}</title>${author}<updated>${data.createdAt}</updated><link rel="http://opds-spec.org/acquisition" type="application/epub+zip" href="/reader/books/${id}/book.epub"/></entry>`;
}

const escaped = (text: string): string =>
  text
    .replace(/\p{Cc}/gu, ' ')
    .replace(/[&<>"]/g, (letter) => ENTITIES[letter]!);
