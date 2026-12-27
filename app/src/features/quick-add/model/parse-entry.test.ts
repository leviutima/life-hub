import { describe, expect, it } from 'vitest';
import { momentOf } from '@/shared/lib/calendar';
import { parseEntry } from './parse-entry';

const SATURDAY = '2026-12-26';
const now = momentOf(SATURDAY, '19:00');
const parse = (text: string) => parseEntry(text, now);

describe('parseEntry', () => {
  it.each([
    ['pagar internet amanhã 9h', 'Pagar internet', '2026-12-27', '09:00'],
    ['Reunião na sexta às 14h30', 'Reunião', '2027-01-01', '14:30'],
    ['Médico 15/01 às 8:15', 'Médico', '2027-01-15', '08:15'],
    ['Viagem dia 3 de março de 2028', 'Viagem', '2028-03-03', null],
    ['comprar pão hoje', 'Comprar pão', '2026-12-26', null],
    ['Entregar até segunda-feira', 'Entregar', '2026-12-28', null],
    ['Dentista depois de amanhã', 'Dentista', '2026-12-28', null],
    ['Boleto dia 5', 'Boleto', '2027-01-05', null],
    ['Boleto dia 31', 'Boleto', '2026-12-31', null],
    ['Revisar em 3 dias', 'Revisar', '2026-12-29', null],
    ['Revisar em uma semana', 'Revisar', '2027-01-02', null],
    ['Ligar pra mãe 20h', 'Ligar pra mãe', '2026-12-26', '20:00'],
    ['Ligar 8h', 'Ligar', '2026-12-27', '08:00'],
    ['Jantar amanhã às 8 da noite', 'Jantar', '2026-12-27', '20:00'],
    ['Almoço domingo ao meio-dia', 'Almoço', '2026-12-27', '12:00'],
    ['Planejar semana que vem', 'Planejar', '2026-12-28', null],
    ['Festa no sábado', 'Festa', '2027-01-02', null],
    ['Aniversário 10/02/27', 'Aniversário', '2027-02-10', null],
  ])('reads "%s"', (text, title, day, time) => {
    expect(parse(text)).toMatchObject({ title, day, time, repeat: null });
  });

  it.each([
    'Tirar a segunda via do boleto',
    'Ler 20 páginas',
    'Comprar 2/3 do material',
    'Conferir 31/02',
    'Ver o filme 1984',
    'Estudar as 5 leis',
    'Resolver a terça parte',
    'Falar com #joana',
    'Levar o dia 45',
  ])('does not invent anything in "%s"', (text) => {
    expect(parse(text)).toEqual({
      title: text,
      area: null,
      day: null,
      time: null,
      repeat: null,
    });
  });

  it.each([
    ['Reunião às 9 com o João', 'Reunião com o João', '09:00'],
    ['Reunião as 9', 'Reunião', '09:00'],
    ['Reunião até às 9 horas', 'Reunião', '09:00'],
    ['Reunião 3h da tarde', 'Reunião', '15:00'],
  ])('reads the time in "%s"', (text, title, time) => {
    expect(parse(text)).toMatchObject({ title, time });
  });

  it.each([
    ['Beber água todo dia 7h', 'Beber água', '2026-12-27', 'day', []],
    ['Beber água todos os dias', 'Beber água', '2026-12-26', 'day', []],
    [
      'Academia toda segunda, quarta e sexta 18h',
      'Academia',
      '2026-12-28',
      'week',
      [1, 3, 5],
    ],
    ['Inglês às terças e quintas', 'Inglês', '2026-12-29', 'week', [2, 4]],
    [
      'Bater ponto dias úteis',
      'Bater ponto',
      '2026-12-28',
      'week',
      [1, 2, 3, 4, 5],
    ],
    ['Regar plantas toda semana', 'Regar plantas', '2026-12-26', 'week', [6]],
    ['Aluguel todo dia 10', 'Aluguel', '2027-01-10', 'month', []],
    ['Fatura todo mês', 'Fatura', '2026-12-26', 'month', []],
    ['Limpar a cada 2 semanas', 'Limpar', '2026-12-26', 'week', [6]],
  ])('repeats "%s"', (text, title, day, unit, weekdays) => {
    expect(parse(text)).toMatchObject({
      title,
      day,
      repeat: { unit, weekdays },
    });
  });

  it('keeps the chosen day of the month and the interval', () => {
    expect(parse('Aluguel todo dia 31').repeat?.monthDay).toBe(31);
    expect(parse('Limpar a cada 2 semanas').repeat?.interval).toBe(2);
  });

  it('reads the area and leaves it out of the title', () => {
    expect(parse('#saúde Marcar exame amanhã')).toMatchObject({
      title: 'Marcar exame',
      area: 'saude',
      day: '2026-12-27',
    });
  });

  it('leaves in the title what the person did not want read', () => {
    expect(
      parseEntry('Ver Sexta 13 #casa', now, new Set(['when'])),
    ).toMatchObject({ title: 'Ver Sexta 13', day: null, area: 'casa' });
    expect(parseEntry('Pão #casa', now, new Set(['area']))).toMatchObject({
      title: 'Pão #casa',
      area: null,
    });
  });

  it('has no title when only the date was written', () => {
    expect(parse('amanhã 9h').title).toBe('');
    expect(parse('   ').title).toBe('');
    expect(parse('🎂 bolo amanhã').title).toBe('🎂 bolo');
  });
});
