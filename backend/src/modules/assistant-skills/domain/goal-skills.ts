import type { Book, Goal } from './book.js';
import { findByName } from './matching.js';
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

const written = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function progressOf({ id, measure }: Goal, { tasks }: Book) {
  const linked = tasks.filter(({ goalId }) => goalId === id);
  const completed = linked.filter(({ doneAt }) => doneAt).length;
  const [done, total, unit] =
    measure.kind === 'tasks'
      ? [completed, linked.filter(({ repeat }) => !repeat).length, 'tarefas']
      : [
          measure.current + (measure.countTasks ? completed : 0),
          measure.target,
          measure.unit,
        ];
  const share = total > 0 ? (done / total) * 100 : 0;
  return { done, total, unit, share: Math.min(100, Math.max(0, share)) };
}
