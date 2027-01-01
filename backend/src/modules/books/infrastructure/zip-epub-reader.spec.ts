import { strToU8, zipSync } from 'fflate';
import { InvalidBookError } from '../domain/errors.js';
import { PNG, sampleEpub } from '../testing/sample-epub.js';
import { ZipEpubReader } from './zip-epub-reader.js';

const reader = new ZipEpubReader();

describe('ZipEpubReader', () => {
  it('reads the title, the author and the cover', () => {
    expect(reader.read(sampleEpub())).toEqual({
      title: 'Dom Casmurro',
      author: 'Machado de Assis',
      cover: PNG,
    });
  });

  it('finds the cover of older books and joins several authors', () => {
    const book = sampleEpub({
      metadata:
        '<dc:title id="t">1984 &amp; outros</dc:title><dc:title>Outro</dc:title><dc:creator>A</dc:creator><dc:creator role="aut">B</dc:creator><meta name="cover" content="img"/>',
      manifest: '<item id="img" href="../c.png"/><item id="x" href="x.html"/>',
      files: { 'c.png': PNG },
    });
    expect(reader.read(book)).toEqual({
      title: '1984 & outros',
      author: 'A, B',
      cover: PNG,
    });
  });

  it.each([
    ['missing', {}],
    ['not an image', { 'OEBPS/images/my cover.png': strToU8('<svg/>') }],
  ])('goes without a cover that is %s', (_, files) => {
    expect(reader.read(sampleEpub({ files })).cover).toBeNull();
  });

  it.each([
    ['text', strToU8('hello')],
    ['nothing', new Uint8Array()],
    ['another zip', zipSync({ 'a.txt': strToU8('a') })],
    ['a book without a title', sampleEpub({ metadata: '' })],
    ['a cut file', sampleEpub().slice(0, 200)],
  ])('refuses %s', (_, content) => {
    expect(() => reader.read(content)).toThrow(InvalidBookError);
  });
});
