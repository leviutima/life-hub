import { quantityIn } from './quantity.js';

describe('quantityIn', () => {
  it.each([
    ['200', 200],
    ['R$ 1.500,50', 1500.5],
    ['1.500 reais', 1500],
    ['78,4 quilos', 78.4],
    ['78.4 kg', 78.4],
    ['2 mil', 2000],
    ['1.000.000', 1_000_000],
    ['três livros', 3],
    ['mais um', 1],
  ])('reads %s', (said, value) => {
    expect(quantityIn(said)).toBe(value);
  });

  it('says when there is no number', () => {
    expect(quantityIn('bastante')).toBeNull();
    expect(quantityIn('9999999999999999')).toBeNull();
  });
});
