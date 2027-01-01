import { RecordKind } from '../../records/domain/entities/record.entity.js';
import { doneOn, habitsOn, isChecked, openTasks, openUntil } from './agenda.js';
import type { Book, Habit, Task, TaskData } from './book.js';
import { addDays, timeIn } from './calendar.js';
import { findByName, wordsOf } from './matching.js';
import { advance } from './repeat.js';
import type {
  RecordWrite,
  SkillCall,
  SkillChoice,
  SkillOutcome,
} from './skill.js';
import { amount } from './wording.js';

export const CHANGES_WITHOUT_ASKING = 5;

const LONGEST_TITLE = 200;
const MOST_CHOICES = 5;
const EVERYTHING = new Set(
  'tudo todas todos resto que sobrou tarefa tarefas as os o de hoje isso minhas'.split(
    ' ',
  ),
);

export function createTask(call: SkillCall, now: Date): SkillOutcome {
  const { values, today, timeZone, requestId } = call;
  const title = values.titulo?.trim().slice(0, LONGEST_TITLE).trim();
  if (!title) {
    return { result: { situation: 'tarefa_sem_nome' } };
  }
  const time = values.horario ?? null;
  const day =
    values.dia ??
    (time === null
      ? null
      : time <= timeIn(timeZone, now)
        ? addDays(today, 1)
        : today);
  const data: TaskData = {
    title,
    notes: '',
    area: null,
    day,
    time,
    reminder: time === null ? null : 0,
    repeat: null,
    goalId: null,
    seriesId: null,
    doneAt: null,
    createdAt: now.toISOString(),
  };
  return {
    result: {
      situation:
        day === null
          ? 'tarefa_sem_dia'
          : time === null
            ? 'tarefa_criada'
            : 'tarefa_com_horario',
      values: { titulo: title, dia: day ?? '', horario: time ?? '' },
    },
    writes: [{ kind: RecordKind.TASK, id: requestId, data }],
  };
}

export function completeTask(
  book: Book,
  call: SkillCall,
  now: Date,
): SkillOutcome {
  return (
    taskOutcome(book, call, now) ??
    habitOutcome(book, call) ??
    alreadyDone(book, call) ?? {
      result: {
        situation: 'tarefa_nao_encontrada',
        values: { titulo: call.values.titulo ?? '' },
        notFound: true,
      },
    }
  );
}

export function checkHabit(
  book: Book,
  call: SkillCall,
  now: Date,
): SkillOutcome {
  return (
    habitOutcome(book, call) ??
    taskOutcome(book, call, now) ?? {
      result: {
        situation: 'habito_nao_encontrado',
        values: { habito: call.values.habito ?? '' },
        notFound: true,
      },
    }
  );
}

export function postponeTasks(book: Book, call: SkillCall): SkillOutcome {
  const { values, today, confirmed } = call;
  const day = values.dia;
  if (!day || day < today) {
    return { result: { situation: 'dia_invalido' } };
  }
  const title = values.titulo ?? '';
  const everything = !values.id && meansEverything(title);
  if (!everything) {
    const found = findTask(book, values.id, title);
    if (found.length === 0) {
      return {
        result: {
          situation: 'tarefa_nao_encontrada',
          values: { titulo: title },
          notFound: true,
        },
      };
    }
    if (found.length > 1) {
      return chooseTask(found, title);
    }
    return {
      result: {
        situation: 'tarefa_adiada',
        values: { titulo: found[0]!.title, dia: day },
      },
      writes: [moved(found[0]!, day)],
    };
  }
  const tasks = openUntil(book.tasks, today).filter((task) => task.day !== day);
  if (tasks.length === 0) {
    return { result: { situation: 'nada_para_adiar' } };
  }
  const quantity = amount(tasks.length, 'tarefa', 'tarefas');
  const items = tasks.map((task) => ({ title: task.title }));
  if (tasks.length > CHANGES_WITHOUT_ASKING && !confirmed) {
    return {
      result: {
        situation: 'confirmar_varias',
        values: { quantidade: quantity },
        confirm: true,
        items,
      },
    };
  }
  return {
    result: {
      situation: tasks.length === 1 ? 'tarefa_adiada' : 'tarefas_adiadas',
      values: { titulo: tasks[0]!.title, quantidade: quantity, dia: day },
      items: tasks.length === 1 ? [] : items,
    },
    writes: tasks.map((task) => moved(task, day)),
  };
}

export function editTask(book: Book, call: SkillCall): SkillOutcome {
  const { id, titulo = '', nome, horario } = call.values;
  const renamed = nome?.trim().slice(0, LONGEST_TITLE).trim();
  if (!renamed && !horario) {
    return { result: { situation: 'tarefa_sem_mudanca' } };
  }
  return withTask(book, id, titulo, ({ id: taskId, ...data }) => ({
    result: {
      situation: renamed ? 'tarefa_renomeada' : 'tarefa_com_novo_horario',
      values: {
        titulo: data.title,
        nome: renamed ?? '',
        horario: horario ?? '',
      },
    },
    writes: [
      {
        kind: RecordKind.TASK,
        id: taskId,
        data: {
          ...data,
          ...(renamed && { title: renamed }),
          ...(horario && {
            time: horario,
            day: data.day ?? call.today,
            reminder: data.reminder ?? 0,
          }),
        },
      },
    ],
  }));
}

export function removeTask(book: Book, call: SkillCall): SkillOutcome {
  const { id, titulo = '' } = call.values;
  if (!id && meansEverything(titulo)) {
    return { result: { situation: 'tarefa_apagar_uma' } };
  }
  return withTask(book, id, titulo, (task) => {
    const values = { titulo: task.title };
    return call.confirmed
      ? {
          result: { situation: 'tarefa_apagada', values },
          writes: [{ kind: RecordKind.TASK, id: task.id, data: null }],
        }
      : {
          result: {
            situation: task.repeat
              ? 'tarefa_repetida_confirmar'
              : 'tarefa_confirmar_apagar',
            values,
            confirm: true,
          },
        };
  });
}

function meansEverything(said: string): boolean {
  return wordsOf(said).every((word) => EVERYTHING.has(word));
}

function withTask(
  book: Book,
  id: string | undefined,
  said: string,
  change: (task: Task) => SkillOutcome,
): SkillOutcome {
  const found = findTask(book, id, said);
  if (found.length > 1) {
    return chooseTask(found, said);
  }
  return found[0]
    ? change(found[0])
    : {
        result: {
          situation: 'tarefa_nao_encontrada',
          values: { titulo: said },
          notFound: true,
        },
      };
}

function taskOutcome(
  book: Book,
  call: SkillCall,
  now: Date,
): SkillOutcome | null {
  if (call.values.habitId) {
    return null;
  }
  const said = call.values.titulo ?? call.values.habito ?? '';
  const found = findTask(book, call.values.id, said);
  if (found.length === 0) {
    return null;
  }
  if (found.length > 1) {
    return chooseTask(found, said);
  }
  const { id, ...data } = found[0]!;
  const doneAt = now.toISOString();
  const { today } = call;
  const day = data.day ?? today;
  const writes: RecordWrite[] = data.repeat
    ? [
        {
          kind: RecordKind.TASK,
          id: `${id}:${day}`,
          data: { ...data, day, repeat: null, seriesId: id, doneAt },
        },
        {
          kind: RecordKind.TASK,
          id,
          data: { ...data, day: advance(data.repeat, day, today) },
        },
      ]
    : [{ kind: RecordKind.TASK, id, data: { ...data, doneAt } }];
  return {
    result: { situation: 'tarefa_concluida', values: { titulo: data.title } },
    writes,
  };
}

function habitOutcome(book: Book, call: SkillCall): SkillOutcome | null {
  const { today, timeZone, values } = call;
  if (values.id) {
    return null;
  }
  const said = values.habito ?? values.titulo ?? '';
  const named = (habits: Habit[]) =>
    values.habitId
      ? habits.filter(({ id }) => id === values.habitId)
      : findByName(habits, ({ title }) => title, said);
  const due = named(habitsOn(book, today, timeZone));
  const found =
    due.length > 0
      ? due
      : named(book.habits.filter((habit) => !habit.archived));
  if (found.length === 0) {
    return null;
  }
  if (found.length > 1) {
    return {
      result: {
        situation: 'varias_tarefas_parecidas',
        values: { titulo: said },
        choices: found.slice(0, MOST_CHOICES).map(({ id, title }) => ({
          label: title,
          values: { habitId: id, habito: title },
        })),
      },
    };
  }
  const { id: habitId, title } = found[0]!;
  if (isChecked(book, habitId, today)) {
    return {
      result: { situation: 'habito_ja_marcado', values: { habito: title } },
    };
  }
  return {
    result: { situation: 'habito_marcado', values: { habito: title } },
    writes: [
      {
        kind: RecordKind.HABIT_CHECK,
        id: `${habitId}:${today}`,
        data: { habitId, day: today },
      },
    ],
  };
}

function alreadyDone(
  { tasks }: Book,
  { values, today, timeZone }: SkillCall,
): SkillOutcome | null {
  const [found] = findByName(
    doneOn(tasks, today, timeZone),
    ({ title }) => title,
    values.titulo ?? '',
  );
  return found
    ? {
        result: {
          situation: 'tarefa_ja_feita',
          values: { titulo: found.title },
        },
      }
    : null;
}

function findTask(
  { tasks }: Book,
  id: string | undefined,
  said: string,
): Task[] {
  const open = openTasks(tasks);
  if (id) {
    return open.filter((task) => task.id === id);
  }
  const found = findByName(open, ({ title }) => title, said);
  const sameTitle = found.every(({ title }) => title === found[0]!.title);
  return sameTitle ? found.slice(0, 1) : found;
}

function chooseTask(found: Task[], said: string): SkillOutcome {
  const choices: SkillChoice[] = [];
  for (const { id, title } of found) {
    if (!choices.some(({ label }) => label === title)) {
      choices.push({ label: title, values: { id, titulo: title } });
    }
  }
  return {
    result: {
      situation: 'varias_tarefas_parecidas',
      values: { titulo: said },
      choices: choices.slice(0, MOST_CHOICES),
    },
  };
}

function moved({ id, ...data }: Task, day: string): RecordWrite {
  return { kind: RecordKind.TASK, id, data: { ...data, day } };
}
