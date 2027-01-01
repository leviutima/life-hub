import { createHash } from 'node:crypto';
import { documentIdsByName, fileName } from './file-name.js';

const md5 = (text: string) => createHash('md5').update(text).digest('hex');

describe('the name the reader gives to a book', () => {
  it('follows its three formats', () => {
    expect(documentIdsByName('Dom Casmurro', 'Machado de Assis')).toEqual([
      md5('Machado de Assis - Dom Casmurro.epub'),
      md5('Dom Casmurro - Machado de Assis.epub'),
      md5('Dom Casmurro.epub'),
    ]);
    expect(documentIdsByName('1984', '')).toEqual([md5('1984.epub')]);
  });

  it('replaces what a card cannot hold and cuts without breaking a letter', () => {
    expect(fileName(' ..O que é? a/b: c. ')).toBe('O que é_ a_b_ c');
    expect(fileName('é'.repeat(60))).toBe('é'.repeat(50));
    expect(fileName(`${'a'.repeat(99)}é`)).toBe('a'.repeat(99));
    expect(fileName('...')).toBe('book');
  });
});
