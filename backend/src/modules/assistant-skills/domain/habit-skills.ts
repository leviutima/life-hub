import { RecordKind } from '../../records/domain/entities/record.entity.js';
import type { Book } from './book.js';
import { wordsOf } from './matching.js';
import type { SkillCall, SkillOutcome } from './skill.js';
import { EVERY_DAY, scheduleIn } from './schedule.js';

const LONGEST_TITLE = 200;

export function createHabit(
  { habits }: Book,
  { values, requestId }: SkillCall,
  now: Date,
): SkillOutcome {
  const { rest, weekdays, time } = scheduleIn(values.habito ?? '');
  const title = rest.slice(0, LONGEST_TITLE).trim();
  if (!title) {
    return { result: { situation: 'habito_sem_nome' } };
  }
  const name = wordsOf(title).join(' ');
  const same = habits.find(
    (habit) => !habit.archived && wordsOf(habit.title).join(' ') === name,
  );
  if (same) {
    return {
      result: { situation: 'habito_ja_existe', values: { habito: same.title } },
    };
  }
  return {
    result: {
      situation: time === null ? 'habito_criado' : 'habito_com_horario',
      values: {
        habito: title,
        dias: described(weekdays ?? EVERY_DAY),
        horario: time ?? '',
      },
    },
    writes: [
      {
        kind: RecordKind.HABIT,
        id: requestId,
        data: {
          title,
          weekdays: weekdays ?? EVERY_DAY,
          time,
          archived: false,
          createdAt: now.toISOString(),
        },
      },
    ],
  };
}

const SHORT_NAMES = [
  'domingo',
  'segunda',
  'terça',
  'quarta',
  'quinta',
  'sexta',
  'sábado',
];

function described(weekdays: readonly number[]): string {
  const key = weekdays.join('');
  if (key === '0123456') {
    return 'todo dia';
  }
  if (key === '12345') {
    return 'de segunda a sexta';
  }
  if (key === '06') {
    return 'no fim de semana';
  }
  const names = weekdays.map((weekday) => SHORT_NAMES[weekday]!);
  const last = names.pop()!;
  return `em ${names.length > 0 ? `${names.join(', ')} e ${last}` : last}`;
}
