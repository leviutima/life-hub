import { AREAS } from '@/entities/area';
import {
  movedTo,
  repeatEvery,
  WORKDAYS,
  type Repeat,
} from '@/entities/task/model/repeat';
import {
  addDays,
  addMonths,
  dayFrom,
  dayOf,
  monthDayOf,
  timeOf,
  weekdayOf,
  type Day,
} from '@/shared/lib/calendar';

export type EntryPart = 'when' | 'area';

export interface Entry {
  title: string;
  area: string | null;
  day: Day | null;
  time: string | null;
  repeat: Repeat | null;
}

const WEEKDAY = '(?:domingo|segunda|terca|quarta|quinta|sexta|sabado)';
const WEEKDAY_NAMES = [
  'domingo',
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
];
const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'marco',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const MONTH = `(?:${MONTH_NAMES.join('|')})`;
const NOT_A_WEEKDAY =
  '(?! (?:via|vez|parte|chance|etapa|fase|edicao|temporada|opcao|camada|serie|guerra|dose|mao)\\b)';
const ACCENTS: Record<string, string> = {
  á: 'a',
  â: 'a',
  ã: 'a',
  é: 'e',
  ê: 'e',
  í: 'i',
  ó: 'o',
  ô: 'o',
  õ: 'o',
  ú: 'u',
  ü: 'u',
  ç: 'c',
};

class Sentence {
  private plain: string;
  private text: string;

  constructor(text: string) {
    this.text = text.normalize('NFC');
    this.plain = this.text.replace(/./gsu, (letter) => {
      const lower = letter.toLowerCase();
      return (ACCENTS[lower] ?? lower).length === letter.length
        ? (ACCENTS[lower] ?? lower)
        : letter;
    });
  }

  take(pattern: string): RegExpExecArray | null {
    return this.takeAs(pattern, (match) => match);
  }

  takeAs<T>(
    pattern: string,
    read: (match: RegExpExecArray) => T | null,
  ): T | null {
    const match = new RegExp(pattern).exec(this.plain);
    const value = match && read(match);
    if (match && value !== null) {
      const end = match.index + match[0].length;
      const blank = '\u0000'.repeat(match[0].length);
      this.plain =
        this.plain.slice(0, match.index) + blank + this.plain.slice(end);
      this.text =
        this.text.slice(0, match.index) + blank + this.text.slice(end);
    }
    return value;
  }

  title(): string {
    const title = this.text
      .replace(/\u0000+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;!?])/g, '$1')
      .replace(/^[\s,;-]+|[\s,;-]+$/g, '');
    return title.charAt(0).toUpperCase() + title.slice(1);
  }
}

export function parseEntry(
  text: string,
  now: number,
  ignored: ReadonlySet<EntryPart> = new Set(),
): Entry {
  const sentence = new Sentence(text);
  const today = dayOf(now);
  const area = ignored.has('area') ? null : takeArea(sentence);
  if (ignored.has('when')) {
    return {
      title: sentence.title(),
      area,
      day: null,
      time: null,
      repeat: null,
    };
  }
  const repeating = takeRepeat(sentence);
  const time = takeTime(sentence);
  const day = takeDay(sentence, today);
  const start =
    time !== null && time <= timeOf(now) ? addDays(today, 1) : today;
  const first =
    day ??
    (repeating ? repeating.firstDay(start) : time !== null ? start : null);
  return {
    title: sentence.title(),
    area,
    day: first,
    time,
    repeat:
      repeating && first ? movedTo(repeating.repeatFrom(first), first) : null,
  };
}

function takeArea(sentence: Sentence): string | null {
  const names = AREAS.map(({ id }) => id).join('|');
  return sentence.take(`#(${names})\\b`)?.[1] ?? null;
}

interface Repeating {
  firstDay(start: Day): Day;
  repeatFrom(day: Day): Repeat;
}

function takeRepeat(sentence: Sentence): Repeating | null {
  const every = sentence.take(
    '\\ba cada (\\d{1,2}) (dia|semana|mes|ano)(?:s|es)?\\b',
  );
  if (every && Number(every[1]) > 0) {
    const unit = unitOf(every[2]!);
    return plain(unit, Number(every[1]));
  }
  const monthDay = sentence.takeAs(
    '\\btodo dia (\\d{1,2})\\b(?!\\s*(?:h|:|/|\\d))',
    (match) => (isMonthDay(Number(match[1])) ? Number(match[1]) : null),
  );
  if (monthDay !== null) {
    return {
      firstDay: (start) => nextMonthDay(start, monthDay),
      repeatFrom: (day) => ({ ...repeatEvery('month', day), monthDay }),
    };
  }
  if (
    sentence.take(
      '\\b(?:(?:em|nos|todos os) )?dias uteis\\b|\\bde segunda a sexta\\b',
    )
  ) {
    return weekly(WORKDAYS);
  }
  if (
    sentence.take('\\b(?:todos os dias|todo(?: santo)? dia|diariamente)\\b')
  ) {
    return plain('day', 1);
  }
  const named = sentence.take(
    `(?:\\b(?:toda|todas as|todo|todos os)|\\baos(?= ${WEEKDAY}s)|(?:\\ba|à)s(?= ${WEEKDAY}s)) ${WEEKDAY}s?(?:-feiras?)?(?:(?:, | e |, e )${WEEKDAY}s?(?:-feiras?)?)*\\b`,
  );
  if (named) {
    return weekly(
      WEEKDAY_NAMES.flatMap((name, weekday) =>
        named[0].includes(name) ? weekday : [],
      ),
    );
  }
  const single = sentence.take(
    '\\b(?:toda (semana)|todo (mes|ano)|(semanal|mensal|anual)mente)\\b',
  );
  if (!single) {
    return null;
  }
  const units: Record<string, string> = {
    semanal: 'semana',
    mensal: 'mes',
    anual: 'ano',
  };
  return plain(unitOf(single[1] ?? single[2] ?? units[single[3]!]!), 1);
}

function plain(unit: Repeat['unit'], interval: number): Repeating {
  return {
    firstDay: (start) => start,
    repeatFrom: (day) => repeatEvery(unit, day, { interval }),
  };
}

function weekly(weekdays: number[]): Repeating {
  return {
    firstDay: (start) => {
      let day = start;
      while (!weekdays.includes(weekdayOf(day))) {
        day = addDays(day, 1);
      }
      return day;
    },
    repeatFrom: (day) => repeatEvery('week', day, { weekdays }),
  };
}

function unitOf(name: string): Repeat['unit'] {
  return name === 'dia'
    ? 'day'
    : name === 'semana'
      ? 'week'
      : name === 'mes'
        ? 'month'
        : 'year';
}

function takeTime(sentence: Sentence): string | null {
  if (sentence.take('\\b(?:ao |a )?meio[- ]dia\\b')) {
    return '12:00';
  }
  const hours = '(?<hours>[01]?\\d|2[0-3])';
  const period = '(?: da (?<period>manha|tarde|noite))';
  const minutes = '(?<minutes>[0-5]\\d)';
  const at = '(?:\\bate )?(?:\\ba|à)s ';
  const patterns = [
    `(?:${at}|\\b)${hours}(?:h${minutes}?|:${minutes.replace('minutes', 'after')}h?)\\b${period}?`,
    `${at}${hours}${period}`,
    `${at}${hours} horas?\\b`,
    `(?:\\bate )?às ${hours}\\b(?!/)`,
    `${at}${hours}(?=\\s*(?:$|[,.;#]))`,
  ];
  for (const pattern of patterns) {
    const groups = sentence.take(pattern)?.groups;
    if (groups) {
      const hour = Number(groups.hours);
      const later = groups.period === 'tarde' || groups.period === 'noite';
      const full = later && hour < 12 ? hour + 12 : hour;
      return `${String(full).padStart(2, '0')}:${groups.minutes ?? groups.after ?? '00'}`;
    }
  }
  return null;
}

function takeDay(sentence: Sentence, today: Day): Day | null {
  const before = '\\b(?:(?:para|pra|ate|em|no|na)(?: o| a)? )?';
  if (sentence.take(`${before}depois de amanha\\b`)) {
    return addDays(today, 2);
  }
  if (sentence.take(`${before}amanha\\b`)) {
    return addDays(today, 1);
  }
  if (sentence.take(`${before}hoje\\b`)) {
    return today;
  }
  const distance = sentence.take(
    '\\b(?:em|daqui a) (\\d{1,3}|uma?) (dia|semana|mes)(?:s|es)?\\b',
  );
  if (distance) {
    const amount = Number(distance[1]) || 1;
    return distance[2] === 'mes'
      ? addMonths(today, amount, monthDayOf(today))
      : addDays(today, amount * (distance[2] === 'semana' ? 7 : 1));
  }
  return (
    takeDate(sentence, before, today) ??
    takeWeek(sentence, before, today) ??
    takeWeekday(sentence, before, today)
  );
}

function takeDate(sentence: Sentence, before: string, today: Day): Day | null {
  return (
    sentence.takeAs(
      `${before}(?:dia )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?\\b(?!/| d[ao]s? )`,
      (match) => dateOf(Number(match[1]), Number(match[2]), match[3], today),
    ) ??
    sentence.takeAs(
      `${before}(?:dia )?(\\d{1,2}) de (${MONTH})(?: de (\\d{4}))?\\b`,
      (match) =>
        dateOf(
          Number(match[1]),
          MONTH_NAMES.indexOf(match[2]!) + 1,
          match[3],
          today,
        ),
    ) ??
    sentence.takeAs(`${before}dia (\\d{1,2})\\b`, (match) =>
      isMonthDay(Number(match[1]))
        ? nextMonthDay(today, Number(match[1]))
        : null,
    )
  );
}

function dateOf(
  date: number,
  month: number,
  year: string | undefined,
  today: Day,
): Day | null {
  if (year) {
    return dayFrom(
      year.length === 2 ? 2000 + Number(year) : Number(year),
      month,
      date,
    );
  }
  const thisYear = Number(today.slice(0, 4));
  const day = dayFrom(thisYear, month, date);
  return day !== null && day >= today
    ? day
    : dayFrom(thisYear + 1, month, date);
}

function takeWeek(sentence: Sentence, before: string, today: Day): Day | null {
  if (sentence.take(`${before}(?:semana que vem|proxima semana)\\b`)) {
    return nextWeekday(today, 1);
  }
  if (sentence.take(`${before}(?:mes que vem|proximo mes)\\b`)) {
    return addMonths(today, 1, 1);
  }
  return null;
}

function takeWeekday(
  sentence: Sentence,
  before: string,
  today: Day,
): Day | null {
  const match = sentence.take(
    `${before}(?:(?:est[ae]|proxim[ao]) )?(${WEEKDAY})(?:-feira| feira)?\\b(?: que vem)?${NOT_A_WEEKDAY}`,
  );
  return match ? nextWeekday(today, WEEKDAY_NAMES.indexOf(match[1]!)) : null;
}

function nextWeekday(today: Day, weekday: number): Day {
  return addDays(today, (weekday - weekdayOf(today) + 7) % 7 || 7);
}

function isMonthDay(value: number): boolean {
  return value >= 1 && value <= 31;
}

function nextMonthDay(start: Day, monthDay: number): Day {
  const candidate = addMonths(start, 0, monthDay);
  return candidate >= start ? candidate : addMonths(start, 1, monthDay);
}
