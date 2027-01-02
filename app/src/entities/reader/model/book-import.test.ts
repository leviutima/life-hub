import { expect, it } from 'vitest';
import { seenIn, summaryOf, type BookImport } from './book-import';

const ended = (values: Partial<BookImport>): BookImport => ({
  state: 'finished',
  total: 9,
  added: 0,
  known: 0,
  refused: [],
  ...values,
});

it('tells what came from the reader', () => {
  expect(summaryOf(ended({ total: 0 }))).toBe(
    'Não achei nenhum EPUB no leitor.',
  );
  expect(summaryOf(ended({ known: 1 }))).toBe(
    'Nenhum livro novo. 1 já estava lá.',
  );
  expect(summaryOf(ended({ added: 1 }))).toBe('1 livro novo na estante.');
  const many = ended({ added: 2, known: 3, refused: ['a', 'b', 'c', 'd'] });
  expect(summaryOf(many)).toBe(
    '2 livros novos na estante. 3 já estavam lá. Não consegui ler: a, b, c e mais 1.',
  );
  expect(seenIn(many)).toBe(9);
});
