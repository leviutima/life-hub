import type { Book, Habit, Task } from './book.js';
import { showDay, showWhatIsLeft } from './day-skills.js';
import { showGoals } from './goal-skills.js';
import type { SkillCall } from './skill.js';
import {
  checkHabit,
  completeTask,
  createTask,
  postponeTasks,
} from './task-skills.js';

const now = new Date('2026-12-28T18:00:00Z');
const today = '2026-12-28';

const task = (id: string, changes: Partial<Task> = {}): Task => ({
  id,
  title: id,
  notes: 'só minha',
  area: null,
  day: today,
  time: null,
  reminder: null,
  repeat: null,
  goalId: null,
  seriesId: null,
  doneAt: null,
  createdAt: '2026-12-20T12:00:00Z',
  ...changes,
});

const habit = (id: string, changes: Partial<Habit> = {}): Habit => ({
  id,
  title: id,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  time: null,
  archived: false,
  createdAt: '2026-12-01T12:00:00Z',
  ...changes,
});

const book = (changes: Partial<Book> = {}): Book => ({
  tasks: [],
  habits: [],
  checks: [],
  skips: [],
  daysOff: [],
  goals: [],
  library: [],
  ...changes,
});

const call = (
  values: Record<string, string> = {},
  confirmed = false,
): SkillCall => ({
  requestId: 'r1',
  values,
  confirmed,
  today,
  timeZone: 'America/Sao_Paulo',
});

describe('task skills', () => {
  it('creates a task in the next time that hour comes', () => {
    const at = (horario: string) =>
      createTask(call({ titulo: 'Remédio', horario }), now).writes![0]!.data;
    expect(at('20:00')).toMatchObject({ day: today, time: '20:00' });
    expect(at('08:00')).toMatchObject({ day: '2026-12-29', reminder: 0 });
    expect(createTask(call({ titulo: 'Pão' }), now)).toMatchObject({
      result: { situation: 'tarefa_sem_dia' },
      writes: [{ id: 'r1', data: { title: 'Pão', day: null, time: null } }],
    });
  });

  it('keeps the record of a repeating task and moves it on', () => {
    const repeat = {
      unit: 'week' as const,
      interval: 1,
      weekdays: [1, 4],
      monthDay: null,
    };
    const { writes } = completeTask(
      book({ tasks: [task('Lixo', { repeat })] }),
      call({ titulo: 'lixo' }),
      now,
    );
    expect(writes).toMatchObject([
      {
        id: `Lixo:${today}`,
        data: { seriesId: 'Lixo', repeat: null, doneAt: now.toISOString() },
      },
      { id: 'Lixo', data: { day: '2026-12-31', doneAt: null, repeat } },
    ]);
  });

  it('asks which one, and does the one that was chosen', () => {
    const tasks = [task('Pagar a luz'), task('Pagar a água')];
    const { result, writes } = completeTask(
      book({ tasks }),
      call({ titulo: 'pagar' }),
      now,
    );
    expect(writes).toBeUndefined();
    const choice = result.choices![1]!;
    expect(choice.label).toBe('Pagar a água');
    expect(
      completeTask(book({ tasks }), call(choice.values), now).writes,
    ).toHaveLength(1);
  });

  it('tells a habit from a task whichever way it was asked', () => {
    const mine = book({
      tasks: [task('Relatório')],
      habits: [habit('Leitura')],
    });
    expect(
      completeTask(mine, call({ titulo: 'leitura' }), now).writes,
    ).toMatchObject([{ kind: 'habit_check', id: `Leitura:${today}` }]);
    expect(
      checkHabit(mine, call({ habito: 'relatório' }), now).writes,
    ).toMatchObject([{ kind: 'task', id: 'Relatório' }]);
    expect(
      checkHabit(mine, call({ habito: 'corrida' }), now).result,
    ).toMatchObject({ situation: 'habito_nao_encontrado', notFound: true });
  });

  it('does not check a habit twice', () => {
    const mine = book({
      habits: [habit('Leitura')],
      checks: [{ id: `Leitura:${today}`, habitId: 'Leitura', day: today }],
    });
    expect(checkHabit(mine, call({ habito: 'leitura' }), now)).toEqual({
      result: { situation: 'habito_ja_marcado', values: { habito: 'Leitura' } },
    });
  });

  it('postpones what is open today and asks before changing many', () => {
    const tasks = [
      task('Velha', { day: '2026-12-20' }),
      task('Hoje'),
      task('Feita', { doneAt: now.toISOString() }),
      task('Depois', { day: '2026-12-30' }),
      task('Sem dia', { day: null }),
    ];
    const { writes } = postponeTasks(
      book({ tasks }),
      call({ dia: '2026-12-29', titulo: 'o resto' }),
    );
    expect(writes!.map(({ id }) => id)).toEqual(['Velha', 'Hoje']);

    const many = Array.from({ length: 6 }, (_, index) => task(`T${index}`));
    const asked = postponeTasks(
      book({ tasks: many }),
      call({ dia: '2026-12-29' }),
    );
    expect(asked.writes).toBeUndefined();
    expect(asked.result).toMatchObject({
      confirm: true,
      values: { quantidade: '6 tarefas' },
    });
    expect(
      postponeTasks(book({ tasks: many }), call({ dia: '2026-12-29' }, true))
        .writes,
    ).toHaveLength(6);
  });

  it('postpones only the task that was named', () => {
    const { result, writes } = postponeTasks(
      book({ tasks: [task('Dentista'), task('Mercado')] }),
      call({ dia: '2026-12-31', titulo: 'o dentista' }),
    );
    expect(result.values).toMatchObject({ titulo: 'Dentista' });
    expect(writes).toMatchObject([
      { id: 'Dentista', data: { day: '2026-12-31', notes: 'só minha' } },
    ]);
  });
});

describe('day skills', () => {
  it('shows the day without the notes', () => {
    const { result } = showDay(
      book({
        tasks: [
          task('Mercado', { time: '19:00' }),
          task('Velha', { day: '2026-12-20' }),
          task('Feita', { doneAt: now.toISOString() }),
        ],
        habits: [habit('Leitura'), habit('Domingo', { weekdays: [0] })],
      }),
      call(),
    );
    expect(result.situation).toBe('dia_com_tarefas');
    expect(result.values).toMatchObject({
      quantidade: '2 tarefas',
      proxima: '"Velha"',
    });
    expect(result.items!.map(({ title }) => title)).toEqual([
      'Velha',
      'Mercado',
      'Leitura',
      'Feita',
    ]);
    expect(JSON.stringify(result)).not.toContain('só minha');
  });

  it('counts what was done late at night in the day of the owner', () => {
    const late = task('Feita', { doneAt: '2026-12-29T01:00:00Z' });
    expect(showDay(book({ tasks: [late] }), call()).result.situation).toBe(
      'dia_terminado',
    );
  });

  it('shows another day', () => {
    const mine = book({ tasks: [task('Dentista', { day: '2026-12-30' })] });
    const at = (dia: string) => showDay(mine, call({ dia })).result.situation;
    expect(at('2026-12-30')).toBe('outro_dia_com_uma_tarefa');
    expect(at('2026-12-31')).toBe('outro_dia_livre');
  });

  it('tells what is left', () => {
    const { result } = showWhatIsLeft(
      book({ tasks: [task('A')], habits: [habit('B')] }),
      call(),
    );
    expect(result.values).toEqual({
      quantidade: '2 coisas',
      lista: '"A" e "B"',
    });
    expect(showWhatIsLeft(book(), call()).result.situation).toBe('dia_livre');
  });

  it('does not charge for a skipped habit, and a check wins over a skip', () => {
    const skip = (habitId: string) => ({
      id: `${habitId}:${today}`,
      habitId,
      day: today,
      reason: 'tired' as const,
    });
    const mine = book({
      habits: [habit('A'), habit('B'), habit('C')],
      checks: [{ id: `B:${today}`, habitId: 'B', day: today }],
      skips: [skip('A'), skip('B')],
    });
    expect(showWhatIsLeft(mine, call()).result.values).toMatchObject({
      lista: '"C"',
    });
    expect(showDay(mine, call()).result.items).toEqual([
      { title: 'A', detail: 'hábito pulado', done: false },
      { title: 'B', detail: 'hábito', done: true },
      { title: 'C', detail: 'hábito', done: false },
    ]);
  });

  it('leaves the habits out of a day off', () => {
    const mine = book({
      habits: [habit('A')],
      daysOff: [{ id: today, day: today }],
    });
    expect(showDay(mine, call()).result.situation).toBe('dia_livre');
    expect(showDay(mine, call({ dia: '2026-12-29' })).result.situation).toBe(
      'outro_dia_so_habitos',
    );
  });
});

describe('goal skills', () => {
  const goal = (id: string) => ({
    id,
    title: id,
    notes: '',
    area: null,
    deadline: null,
    measure: {
      kind: 'number' as const,
      current: 3,
      target: 12,
      unit: 'livros',
      countTasks: true,
      countBooks: false,
    },
    focusedAt: null,
    doneAt: null,
    createdAt: '2026-12-01T12:00:00Z',
  });

  it('counts the finished tasks of the goal', () => {
    const { result } = showGoals(
      book({
        goals: [goal('Ler'), goal('Viagem')],
        tasks: [task('A', { goalId: 'Ler', doneAt: now.toISOString() })],
      }),
      call({ titulo: 'ler' }),
    );
    expect(result).toMatchObject({
      situation: 'meta_andamento',
      values: { andamento: '33%' },
      items: [{ detail: '33%: 4 de 12 livros' }],
    });
  });

  it('counts the books finished since the goal was created', () => {
    const library = ['2026-11-30', '2026-12-10', '2026-12-20'].map((day) => ({
      id: day,
      title: day,
      author: '',
      status: 'done' as const,
      pages: null,
      startedAt: null,
      doneAt: `${day}T12:00:00.000Z`,
      file: null,
      createdAt: '2026-11-01T12:00:00.000Z',
    }));
    const reading = goal('Ler');
    reading.measure.countBooks = true;
    const { items } = showGoals(
      book({ goals: [reading], library }),
      call({ titulo: 'ler' }),
    ).result;
    expect(items).toMatchObject([{ detail: '42%: 5 de 12 livros' }]);
  });

  it('lists them all when none was named', () => {
    const goals = [goal('Ler'), goal('Viagem')];
    expect(showGoals(book({ goals }), call()).result.items).toHaveLength(2);
    expect(showGoals(book(), call()).result.situation).toBe('sem_metas');
  });
});
