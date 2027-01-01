import type { Book, Goal, Habit, Task } from './book.js';
import { changeGoal, type GoalChange } from './goal-skills.js';
import { createHabit } from './habit-skills.js';
import type { SkillCall } from './skill.js';
import { editTask, removeTask } from './task-skills.js';

const now = new Date('2026-12-28T18:00:00Z');
const today = '2026-12-28';
const createdAt = '2026-12-01T12:00:00Z';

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
  createdAt,
  ...changes,
});

const goal = (id: string, current: number, countTasks = false): Goal => ({
  id,
  title: id,
  notes: '',
  area: null,
  deadline: null,
  measure: {
    kind: 'number',
    current,
    target: 3000,
    unit: 'reais',
    countTasks,
    countBooks: false,
  },
  focusedAt: null,
  doneAt: null,
  createdAt,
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
  values: Record<string, string>,
  confirmed = false,
): SkillCall => ({
  requestId: 'r1',
  values,
  confirmed,
  today,
  timeZone: 'America/Sao_Paulo',
});

describe('editTask', () => {
  const tasks = [task('Mercado'), task('Dentista', { day: null })];

  it('changes the name and keeps the rest', () => {
    const { result, writes } = editTask(
      book({ tasks }),
      call({ titulo: 'mercado', nome: 'Feira' }),
    );
    expect(result).toMatchObject({
      situation: 'tarefa_renomeada',
      values: { titulo: 'Mercado', nome: 'Feira' },
    });
    expect(writes).toMatchObject([
      {
        id: 'Mercado',
        data: { title: 'Feira', notes: 'só minha', day: today },
      },
    ]);
  });

  it('gives a day and a reminder to a task that gets a time', () => {
    const { writes } = editTask(
      book({ tasks }),
      call({ titulo: 'dentista', horario: '15:00' }),
    );
    expect(writes).toMatchObject([
      { data: { title: 'Dentista', time: '15:00', day: today, reminder: 0 } },
    ]);
  });

  it('asks what to change, and which task', () => {
    const twins = [task('Pagar luz'), task('Pagar internet')];
    expect(
      editTask(book({ tasks }), call({ titulo: 'mercado' })).result.situation,
    ).toBe('tarefa_sem_mudanca');
    expect(
      editTask(book({ tasks: twins }), call({ titulo: 'pagar', nome: 'X' })),
    ).toMatchObject({ result: { choices: [{}, {}] } });
    expect(
      editTask(book({ tasks }), call({ titulo: 'praia', nome: 'X' })).result,
    ).toMatchObject({ situation: 'tarefa_nao_encontrada', notFound: true });
  });
});

describe('removeTask', () => {
  it('only removes after the confirmation', () => {
    const tasks = [task('Mercado')];
    const asked = removeTask(book({ tasks }), call({ titulo: 'mercado' }));
    expect(asked).toEqual({
      result: {
        situation: 'tarefa_confirmar_apagar',
        values: { titulo: 'Mercado' },
        confirm: true,
      },
    });
    expect(
      removeTask(book({ tasks }), call({ titulo: 'mercado' }, true)).writes,
    ).toEqual([{ kind: 'task', id: 'Mercado', data: null }]);
  });

  it('does not remove everything at once', () => {
    const tasks = [task('Mercado'), task('Todas as contas')];
    const { result, writes } = removeTask(
      book({ tasks }),
      call({ titulo: 'Todas as tarefas' }, true),
    );
    expect(result).toEqual({ situation: 'tarefa_apagar_uma' });
    expect(writes).toBeUndefined();
  });

  it('warns that a repeating task goes with the next ones', () => {
    const repeat = {
      unit: 'day' as const,
      interval: 1,
      weekdays: [],
      monthDay: null,
    };
    expect(
      removeTask(
        book({ tasks: [task('Lixo', { repeat })] }),
        call({ titulo: 'lixo' }),
      ).result.situation,
    ).toBe('tarefa_repetida_confirmar');
  });
});

describe('createHabit', () => {
  it('reads the days from the phrase', () => {
    const { result, writes } = createHabit(
      book(),
      call({ habito: 'Academia toda segunda e quarta às 7h' }),
      now,
    );
    expect(result).toEqual({
      situation: 'habito_com_horario',
      values: {
        habito: 'Academia',
        dias: 'em segunda e quarta',
        horario: '07:00',
      },
    });
    expect(writes).toMatchObject([
      {
        id: 'r1',
        data: { title: 'Academia', weekdays: [1, 3], time: '07:00' },
      },
    ]);
  });

  it('is for every day when the phrase has no days', () => {
    expect(createHabit(book(), call({ habito: 'Ler' }), now)).toMatchObject({
      result: { situation: 'habito_criado', values: { dias: 'todo dia' } },
      writes: [{ data: { weekdays: [0, 1, 2, 3, 4, 5, 6], time: null } }],
    });
  });

  it('does not create the same habit twice, nor one without a name', () => {
    const habit: Habit = {
      id: 'h1',
      title: 'Ler',
      weekdays: [1],
      time: null,
      archived: false,
      createdAt,
    };
    expect(
      createHabit(book({ habits: [habit] }), call({ habito: 'ler' }), now),
    ).toEqual({
      result: { situation: 'habito_ja_existe', values: { habito: 'Ler' } },
    });
    expect(
      createHabit(book(), call({ habito: 'todo dia' }), now).result.situation,
    ).toBe('habito_sem_nome');
  });
});

describe('changeGoal', () => {
  const change = (changed: Goal, valor: string, how: GoalChange) =>
    changeGoal(
      book({
        goals: [changed],
        tasks: [
          task('feita', { goalId: changed.id, doneAt: now.toISOString() }),
        ],
      }),
      call({ titulo: changed.title, valor }),
      how,
    );
  const currentIn = ({ writes }: ReturnType<typeof change>) =>
    (writes![0]!.data as unknown as { measure: { current: number } }).measure
      .current;

  it('adds to the goal or sets where it is', () => {
    const added = change(goal('Viagem', 1000), '200 reais', 'add');
    expect(currentIn(added)).toBe(1200);
    expect(added.result).toEqual({
      situation: 'meta_atualizada',
      values: { titulo: 'Viagem', atual: '1.200', total: '3.000 reais' },
    });
    expect(currentIn(change(goal('Viagem', 1000), '1.500', 'set'))).toBe(1500);
  });

  it('counts the linked tasks in the value that was said', () => {
    expect(currentIn(change(goal('Livros', 4, true), '8', 'set'))).toBe(7);
  });

  it('celebrates when the goal is reached', () => {
    expect(change(goal('Viagem', 2900), '100', 'add').result.situation).toBe(
      'meta_batida',
    );
  });

  it('changes nothing without a number or in a goal made of tasks', () => {
    const silent = change(goal('Viagem', 1000), 'bastante', 'add');
    expect(silent.result.situation).toBe('meta_sem_valor');
    expect(silent.writes).toBeUndefined();
    const byTasks: Goal = { ...goal('Obra', 0), measure: { kind: 'tasks' } };
    const refused = change(byTasks, '3', 'add');
    expect(refused.result.situation).toBe('meta_por_tarefas');
    expect(refused.writes).toBeUndefined();
  });
});
