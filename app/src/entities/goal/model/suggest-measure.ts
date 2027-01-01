import type { NumberMeasure } from './goal';

const FIRST_NUMBER =
  /(?<![\d.,/])\d{1,3}(?:\.\d{3})+(?![\d.,/]*\d)|(?<![\d.,/])\d{1,9}(?![\d.,/]*\d)/;
const DEFAULT_TARGET = 10;

export const mentionsBooks = (text: string): boolean =>
  /(?<!\p{L})livros?(?!\p{L})/iu.test(text);

export function suggestMeasure(title: string): NumberMeasure {
  const written = FIRST_NUMBER.exec(title)?.[0].replaceAll('.', '');
  return {
    kind: 'number',
    current: 0,
    target: Number(written) || DEFAULT_TARGET,
    unit: '',
    countTasks: false,
    countBooks: mentionsBooks(title),
  };
}
