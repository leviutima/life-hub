import { findByName } from './matching.js';

const titles = [
  'Pagar a internet',
  'Pagar a luz',
  'Reunião com o João',
  'Ler',
  'life-hub',
];

const find = (said: string) => findByName(titles, (title) => title, said);

describe('findByName', () => {
  it.each([
    ['internet', 'Pagar a internet'],
    ['pagar internet', 'Pagar a internet'],
    ['a reuniao', 'Reunião com o João'],
    ['REUNIÃO COM JOÃO', 'Reunião com o João'],
    ['intenet', 'Pagar a internet'],
    ['lifehub', 'life-hub'],
    ['o life hub', 'life-hub'],
    ['ler um pouco', 'Ler'],
  ])('finds %s', (said, title) => {
    expect(find(said)).toEqual([title]);
  });

  it('gives every name that fits', () => {
    expect(find('pagar')).toEqual(['Pagar a internet', 'Pagar a luz']);
  });

  it.each(['mercado', '', '?!', 'lua'])('does not guess %s', (said) => {
    expect(find(said)).toEqual([]);
  });
});
