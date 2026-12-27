import { describe, expect, it } from 'vitest';
import { summarizeDay } from './summarize-day';

const day = {
  late: [{ time: '08:00' }],
  tasks: [{ time: '16:00' }, { time: null }],
  tasksDone: 1,
  habits: [{ time: '21:00' }],
  habitsDone: 1,
};

describe('the summary of the day', () => {
  it('counts what is done and what is left', () => {
    expect(summarizeDay(day, '14:20')).toEqual({
      done: 2,
      total: 6,
      title: 'Faltam 4 coisas',
      detail: '3 tarefas e 1 hábito. Próxima: 16:00.',
    });
  });

  it.each([
    ['16:00', 'Próxima: 16:00.'],
    ['16:01', 'Próxima: 21:00.'],
  ])('at %s points to the next time', (now, text) => {
    expect(summarizeDay(day, now)?.detail).toContain(text);
  });

  it('does not point to a time that went by', () => {
    expect(summarizeDay(day, '22:00')?.detail).toBe('3 tarefas e 1 hábito.');
  });

  it('writes a single thing in the singular', () => {
    expect(
      summarizeDay({ ...day, late: [], tasks: [], tasksDone: 0 }, '22:00'),
    ).toMatchObject({ title: 'Falta 1 coisa', detail: '1 hábito.' });
  });

  it('says when everything is done', () => {
    expect(
      summarizeDay({ ...day, late: [], tasks: [], habits: [] }, '14:20'),
    ).toEqual({
      done: 2,
      total: 2,
      title: 'Tudo feito por hoje',
      detail: '1 tarefa e 1 hábito.',
    });
  });

  it('has nothing to say about an empty day', () => {
    expect(
      summarizeDay(
        { late: [], tasks: [], tasksDone: 0, habits: [], habitsDone: 0 },
        '14:20',
      ),
    ).toBeNull();
  });
});
