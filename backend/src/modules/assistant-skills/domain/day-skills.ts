import {
  doneOn,
  habitsOn,
  isChecked,
  isPending,
  isSkipped,
  openTasks,
  openUntil,
} from './agenda.js';
import type { Book, Task } from './book.js';
import type { SkillCall, SkillItem, SkillOutcome } from './skill.js';
import { amount, listed, quoted } from './wording.js';

export function showDay(book: Book, call: SkillCall): SkillOutcome {
  const { today, timeZone } = call;
  const day = call.values.dia ?? today;
  const isToday = day === today;
  const tasks = isToday
    ? openUntil(book.tasks, today)
    : openTasks(book.tasks).filter((task) => task.day === day);
  const habits = habitsOn(book, day, timeZone);
  const pending = habits.filter(({ id }) => isPending(book, id, day));
  const done = isToday ? doneOn(book.tasks, today, timeZone) : [];
  const items: SkillItem[] = [
    ...tasks.map((task) => ({
      title: task.title,
      detail: detailOf(task, day),
    })),
    ...habits.map(({ id, title }) => ({
      title,
      detail: isSkipped(book, id, day) ? 'hábito pulado' : 'hábito',
      done: isChecked(book, id, day),
    })),
    ...done.map(({ title }) => ({ title, done: true })),
  ];
  const values = {
    dia: day,
    quantidade: amount(tasks.length, 'tarefa', 'tarefas'),
    habitos: amount(pending.length, 'hábito', 'hábitos'),
    proxima: tasks[0] ? nameOf(tasks[0], day) : '',
  };
  const when = isToday ? 'dia' : 'outro_dia';
  if (tasks.length > 0) {
    const situation =
      tasks.length === 1 ? `${when}_com_uma_tarefa` : `${when}_com_tarefas`;
    return { result: { situation, values, items } };
  }
  if (pending.length > 0) {
    return { result: { situation: `${when}_so_habitos`, values, items } };
  }
  const finished = done.length > 0 || habits.length > 0;
  return {
    result: {
      situation: isToday && finished ? 'dia_terminado' : `${when}_livre`,
      values,
      items,
    },
  };
}

export function showWhatIsLeft(book: Book, call: SkillCall): SkillOutcome {
  const { today, timeZone } = call;
  const tasks = openUntil(book.tasks, today);
  const habits = habitsOn(book, today, timeZone).filter(({ id }) =>
    isPending(book, id, today),
  );
  const titles = [...tasks, ...habits].map(({ title }) => title);
  if (titles.length === 0) {
    return showDay(book, { ...call, values: {} });
  }
  const quantity =
    habits.length === 0
      ? amount(tasks.length, 'tarefa', 'tarefas')
      : tasks.length === 0
        ? amount(habits.length, 'hábito', 'hábitos')
        : amount(titles.length, 'coisa', 'coisas');
  return {
    result: {
      situation: titles.length === 1 ? 'falta_uma' : 'falta_no_dia',
      values: { quantidade: quantity, lista: listed(titles) },
      items: [
        ...tasks.map((task) => ({
          title: task.title,
          detail: detailOf(task, today),
        })),
        ...habits.map(({ title }) => ({ title, detail: 'hábito' })),
      ],
    },
  };
}

function detailOf(task: Task, day: string): string {
  return task.day !== null && task.day < day ? 'atrasada' : (task.time ?? '');
}

function nameOf(task: Task, day: string): string {
  return task.time && task.day === day
    ? `${quoted(task.title)}, às ${task.time}`
    : quoted(task.title);
}
