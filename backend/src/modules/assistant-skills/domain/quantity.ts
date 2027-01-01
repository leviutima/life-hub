const WORDS = new Map(
  'um uma dois duas tres quatro cinco seis sete oito nove dez'
    .split(' ')
    .map((word, index) => [
      word,
      [1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10][index]!,
    ]),
);

const LARGEST = 1e12;

export function quantityIn(said: string): number | null {
  const number = /-?\d+(?:\.\d{3})+(?:,\d+)?(?!\d)|-?\d+(?:[.,]\d+)?/.exec(
    said,
  );
  const thousand = /\d\s*mil(?![\p{L}])/iu.test(said);
  if (number) {
    const text = number[0];
    const value = Number(
      /\.\d{3}(?:\D|$)/.test(text) || text.includes(',')
        ? text.replaceAll('.', '').replace(',', '.')
        : text,
    );
    const total = thousand ? value * 1000 : value;
    return Math.abs(total) <= LARGEST ? total : null;
  }
  for (const word of said
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}]+/u)) {
    const value = WORDS.get(word);
    if (value !== undefined) {
      return value;
    }
  }
  return null;
}
