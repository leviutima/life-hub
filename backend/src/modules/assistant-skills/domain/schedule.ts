const NAMES = [
  'domingo',
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
];
const NAME = `(?:${NAMES.join('|')})s?(?:[- ]feiras?)?`;

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

const RULES: [pattern: string, weekdays: number[] | null][] = [
  [
    '(?:(?:em|nos|todos os) )?dias uteis|(?:durante a|de dia de) semana|de segunda a sexta(?:[- ]feira)?',
    [1, 2, 3, 4, 5],
  ],
  ['(?:no|nos|todo|todos os) (?:fim|fins|final|finais) de semana', [0, 6]],
  ['todos os dias|todo(?: santo)? dia|diariamente', EVERY_DAY],
  [
    `(?:toda|todas as|todo|todos os|as|aos|na|no) ${NAME}(?:(?:, | e |, e )(?:as |aos |na |no )?${NAME})*`,
    null,
  ],
];

const HOUR = '([01]?\\d|2[0-3])';
const PERIOD = '(?: da (manha|tarde|noite))?';
const TIMES = [
  `(?:as |a )?${HOUR}(?:h|:)([0-5]\\d)h?${PERIOD}`,
  `(?:as |a )?${HOUR} ?h(?:oras?)?${PERIOD}`,
  `as? ${HOUR}${PERIOD}`,
];

export interface Schedule {
  rest: string;
  weekdays: number[] | null;
  time: string | null;
}

export function scheduleIn(said: string): Schedule {
  const sentence = new Sentence(said);
  const time = timeFrom(sentence);
  return { weekdays: weekdaysFrom(sentence), time, rest: sentence.rest() };
}

function weekdaysFrom(sentence: Sentence): number[] | null {
  for (const [pattern, weekdays] of RULES) {
    const found = sentence.take(pattern);
    if (found) {
      return (
        weekdays ??
        NAMES.flatMap((name, weekday) =>
          found[0].includes(name) ? [weekday] : [],
        )
      );
    }
  }
  return null;
}

function timeFrom(sentence: Sentence): string | null {
  if (sentence.take('(?:ao |a )?meio[- ]dia')) {
    return '12:00';
  }
  const [withMinutes, ...withoutMinutes] = TIMES;
  const exact = sentence.take(withMinutes!);
  if (exact) {
    return clock(exact[1]!, exact[2]!, exact[3]);
  }
  for (const pattern of withoutMinutes) {
    const found = sentence.take(pattern);
    if (found) {
      return clock(found[1]!, '00', found[2]);
    }
  }
  return null;
}

function clock(hours: string, minutes: string, period?: string): string {
  const hour = Number(hours);
  const later = (period === 'tarde' || period === 'noite') && hour < 12;
  return `${String(later ? hour + 12 : hour).padStart(2, '0')}:${minutes}`;
}

class Sentence {
  private text: string;

  constructor(text: string) {
    this.text = text.normalize('NFC');
  }

  take(pattern: string): RegExpExecArray | null {
    const match = new RegExp(
      `(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`,
      'u',
    ).exec(Array.from(this.text, plainLetter).join(''));
    if (match) {
      const end = match.index + match[0].length;
      this.text = `${this.text.slice(0, match.index)} ${this.text.slice(end)}`;
    }
    return match;
  }

  rest(): string {
    return this.text.replace(/\s+/g, ' ').replace(/^[\s,;.-]+|[\s,;.-]+$/g, '');
  }
}

function plainLetter(letter: string): string {
  const plain = letter.normalize('NFD').charAt(0).toLowerCase();
  return plain.length === letter.length ? plain : letter;
}
