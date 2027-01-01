import { scheduleIn } from './schedule.js';

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

describe('scheduleIn', () => {
  it.each([
    ['Ler todo dia', 'Ler', EVERY_DAY],
    ['Ler todos os dias antes de dormir', 'Ler antes de dormir', EVERY_DAY],
    ['Academia toda segunda, quarta e sexta', 'Academia', [1, 3, 5]],
    ['Academia às terças e quintas', 'Academia', [2, 4]],
    ['Estudar inglês nos dias úteis', 'Estudar inglês', [1, 2, 3, 4, 5]],
    ['Café de segunda a sexta', 'Café', [1, 2, 3, 4, 5]],
    ['Correr no fim de semana', 'Correr', [0, 6]],
    ['Faxina todo sábado', 'Faxina', [6]],
  ])('reads the days of %s', (said, rest, weekdays) => {
    expect(scheduleIn(said)).toEqual({ rest, weekdays, time: null });
  });

  it.each([
    ['Ler todo dia às 21h', 'Ler', EVERY_DAY, '21:00'],
    ['Academia toda segunda e quarta às 7h30', 'Academia', [1, 3], '07:30'],
    ['Remédio às 9 da noite', 'Remédio', null, '21:00'],
    ['Remédio às 8 horas todo dia', 'Remédio', EVERY_DAY, '08:00'],
    ['Almoçar ao meio-dia', 'Almoçar', null, '12:00'],
    ['Caminhar 18:15', 'Caminhar', null, '18:15'],
  ])('reads the time of %s', (said, rest, weekdays, time) => {
    expect(scheduleIn(said)).toEqual({ rest, weekdays, time });
  });

  it('leaves names that only look like days or times', () => {
    for (const said of [
      'Beber água',
      'Rever a segunda temporada',
      'Beber 2 litros de água',
      'Ler 20 páginas',
    ]) {
      expect(scheduleIn(said)).toEqual({
        rest: said,
        weekdays: null,
        time: null,
      });
    }
  });
});
