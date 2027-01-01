import { RecordKind } from '../../records/domain/entities/record.entity.js';
import type { Book, Goal } from './book.js';
import { findByName } from './matching.js';
import { quantityIn } from './quantity.js';
import type { SkillCall, SkillOutcome } from './skill.js';
import { amount, percent } from './wording.js';

export function showGoals(book: Book, { values }: SkillCall): SkillOutcome {
  const open = book.goals
    .filter(({ doneAt }) => !doneAt)
    .sort((a, b) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9'));
  if (open.length === 0) {
    return { result: { situation: 'sem_metas' } };
  }
  const said = values.titulo ?? '';
  const found = said ? findByName(open, ({ title }) => title, said) : open;
  if (found.length === 0) {
    return {
      result: {
        situation: 'meta_nao_encontrada',
        values: { titulo: said },
        notFound: true,
      },
    };
  }
  const items = found.map((goal) => {
    const { done, total, unit, share } = progressOf(goal, book);
    return {
      title: goal.title,
      detail:
        `${percent(share)}: ${written(done)} de ${written(total)} ${unit}`.trim(),
    };
  });
  if (found.length === 1) {
    const goal = found[0]!;
    return {
      result: {
        situation: 'meta_andamento',
        values: {
          titulo: goal.title,
          andamento: percent(progressOf(goal, book).share),
        },
        items,
      },
    };
  }
  return {
    result: {
      situation: 'metas_andamento',
      values: { quantidade: amount(found.length, 'meta', 'metas') },
      items,
    },
  };
}

export type GoalChange = 'add' | 'set';

export function changeGoal(
  book: Book,
  { values }: SkillCall,
  change: GoalChange,
): SkillOutcome {
  const { id, titulo: said = '', valor = '' } = values;
  const open = book.goals.filter(({ doneAt }) => !doneAt);
  const found = id
    ? open.filter((goal) => goal.id === id)
    : findByName(open, ({ title }) => title, said);
  if (found.length === 0) {
    return {
      result: {
        situation: 'meta_nao_encontrada',
        values: { titulo: said },
        notFound: true,
      },
    };
  }
  if (found.length > 1) {
    return {
      result: {
        situation: 'varias_metas_parecidas',
        values: { titulo: said },
        choices: found.slice(0, MOST_CHOICES).map((goal) => ({
          label: goal.title,
          values: { id: goal.id, titulo: goal.title },
        })),
      },
    };
  }
  const { id: goalId, ...data } = found[0]!;
  const { measure, title } = data;
  if (measure.kind === 'tasks') {
    return {
      result: { situation: 'meta_por_tarefas', values: { titulo: title } },
    };
  }
  const quantity = quantityIn(valor);
  if (quantity === null) {
    return {
      result: { situation: 'meta_sem_valor', values: { titulo: title } },
    };
  }
  const { done } = progressOf(found[0]!, book);
  const difference = change === 'add' ? quantity : quantity - done;
  const current = Number((measure.current + difference).toFixed(6));
  if (Math.abs(current) > LARGEST) {
    return {
      result: { situation: 'meta_sem_valor', values: { titulo: title } },
    };
  }
  const after = Number((done + difference).toFixed(6));
  return {
    result: {
      situation: after >= measure.target ? 'meta_batida' : 'meta_atualizada',
      values: {
        titulo: title,
        atual: written(after),
        total: `${written(measure.target)} ${measure.unit}`.trim(),
      },
    },
    writes: [
      {
        kind: RecordKind.GOAL,
        id: goalId,
        data: { ...data, measure: { ...measure, current } },
      },
    ],
  };
}

const MOST_CHOICES = 5;
const LARGEST = 1e12;

const written = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function progressOf({ id, measure, createdAt }: Goal, book: Book) {
  const linked = book.tasks.filter(({ goalId }) => goalId === id);
  const completed = linked.filter(({ doneAt }) => doneAt).length;
  const finished = book.library.filter(
    ({ doneAt }) => doneAt && doneAt >= createdAt,
  ).length;
  const [done, total, unit] =
    measure.kind === 'tasks'
      ? [completed, linked.filter(({ repeat }) => !repeat).length, 'tarefas']
      : [
          measure.current +
            (measure.countTasks ? completed : 0) +
            (measure.countBooks ? finished : 0),
          measure.target,
          measure.unit,
        ];
  const share = total > 0 ? (done / total) * 100 : 0;
  return { done, total, unit, share: Math.min(100, Math.max(0, share)) };
}
