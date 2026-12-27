interface Timed {
  time: string | null;
}

interface DayItems {
  late: readonly Timed[];
  tasks: readonly Timed[];
  tasksDone: number;
  habits: readonly Timed[];
  habitsDone: number;
}

export interface DaySummary {
  done: number;
  total: number;
  title: string;
  detail: string;
}

export function summarizeDay(
  { late, tasks, tasksDone, habits, habitsDone }: DayItems,
  now: string,
): DaySummary | null {
  const openTasks = late.length + tasks.length;
  const left = openTasks + habits.length;
  const done = tasksDone + habitsDone;
  const total = done + left;
  if (total === 0) {
    return null;
  }
  if (left === 0) {
    return {
      done,
      total,
      title: 'Tudo feito por hoje',
      detail: `${amounts(tasksDone, habitsDone)}.`,
    };
  }
  const next = [...tasks, ...habits]
    .flatMap(({ time }) => (time !== null && time >= now ? [time] : []))
    .sort()
    .at(0);
  return {
    done,
    total,
    title: left === 1 ? 'Falta 1 coisa' : `Faltam ${left} coisas`,
    detail: [
      `${amounts(openTasks, habits.length)}.`,
      next && `Próxima: ${next}.`,
    ]
      .filter(Boolean)
      .join(' '),
  };
}

function amounts(tasks: number, habits: number): string {
  return [
    tasks > 0 && (tasks === 1 ? '1 tarefa' : `${tasks} tarefas`),
    habits > 0 && (habits === 1 ? '1 hábito' : `${habits} hábitos`),
  ]
    .filter(Boolean)
    .join(' e ');
}
