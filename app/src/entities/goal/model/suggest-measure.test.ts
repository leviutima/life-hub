import { expect, it } from 'vitest';
import { suggestMeasure } from './suggest-measure';

it.each([
  ['Ler 12 livros', 12],
  ['Juntar R$ 10.000 para a viagem', 10000],
  ['Correr 5 km em 30 min', 5],
  ['Aprender inglês', 10],
  ['Treinar 0 vezes', 10],
  ['Terminar até 31/12', 10],
  ['Baixar para 72,5 kg', 10],
])('starts the target of "%s" at %d', (title, target) => {
  expect(suggestMeasure(title)).toMatchObject({ current: 0, target });
});
