const FILLERS = new Set(
  'a o as os um uma de do da dos das para pra no na meu minha'.split(' '),
);

const SHORTEST_WITH_TYPO = 5;

export function wordsOf(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function findByName<T>(
  items: readonly T[],
  nameOf: (item: T) => string,
  said: string,
): T[] {
  const wanted = relevant(said);
  if (wanted.length === 0) {
    return [];
  }
  const named = items.map((item) => ({ item, words: relevant(nameOf(item)) }));
  const joined = wanted.join('');
  const tests: ((words: string[]) => boolean)[] = [
    (words) => words.join('') === joined,
    (words) => contains(words, wanted),
    (words) => words.length > 0 && contains(wanted, words),
  ];
  for (const matches of tests) {
    const found = named.filter(({ words }) => matches(words));
    if (found.length > 0) {
      return found.map(({ item }) => item);
    }
  }
  return [];
}

function relevant(text: string): string[] {
  const words = wordsOf(text);
  const kept = words.filter((word) => !FILLERS.has(word));
  return kept.length > 0 ? kept : words;
}

function contains(words: string[], wanted: string[]): boolean {
  return wanted.every((word) =>
    words.some((candidate) => alike(candidate, word)),
  );
}

function alike(a: string, b: string): boolean {
  return (
    a === b ||
    (Math.min(a.length, b.length) >= SHORTEST_WITH_TYPO && oneTypo(a, b))
  );
}

function oneTypo(a: string, b: string): boolean {
  let start = 0;
  while (start < a.length && a[start] === b[start]) {
    start += 1;
  }
  const [restA, restB] = [a.slice(start), b.slice(start)];
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1)
  );
}
