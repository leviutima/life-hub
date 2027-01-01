import { XMLParser } from 'fast-xml-parser';
import { catalogOf } from './opds.js';

const book = (title: string) => ({
  id: title.length.toString(),
  data: {
    title,
    author: 'A & B',
    status: 'queue' as const,
    pages: null,
    startedAt: null,
    doneAt: null,
    file: null,
    createdAt: '2027-01-01T12:00:00.000Z',
  },
});

interface Feed {
  feed: { entry?: { title: string }[]; link?: { '@_rel': string }[] };
}

const read = (xml: string) =>
  new XMLParser({
    ignoreAttributes: false,
    isArray: (name) => name === 'entry' || name === 'link',
  }).parse(xml) as Feed;

describe('the catalog', () => {
  it('survives any title', () => {
    const title = 'Um <b>"título"</b> & tal\u0007';
    const { feed } = read(catalogOf([book(title)], 1));
    expect(feed.entry).toMatchObject([
      { title: 'Um <b>"título"</b> & tal', author: { name: 'A & B' } },
    ]);
    expect(feed.link).toBeUndefined();
  });

  it('is split in pages', () => {
    const books = Array.from({ length: 120 }, (_, i) => book(`Livro ${i}`));
    const pages = [1, 2, 3].map((page) => read(catalogOf(books, page)).feed);
    expect(pages.map(({ entry }) => entry!.length)).toEqual([50, 50, 20]);
    expect(pages.map(({ link }) => link!.map((item) => item['@_rel']))).toEqual(
      [['next'], ['previous', 'next'], ['previous']],
    );
  });

  it('may be empty', () => {
    expect(read(catalogOf([], 1)).feed.entry).toBeUndefined();
  });
});
