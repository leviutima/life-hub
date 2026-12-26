import { expect, it } from 'vitest';
import { describeSync } from './describe-sync';

const now = 1_000_000;
const calm = {
  pending: 0,
  refused: 0,
  syncing: false,
  syncedAt: now - 120_000,
  failed: false,
};

it.each([
  [calm, 'Tudo salvo no servidor, há 2 min'],
  [{ ...calm, syncedAt: null, syncing: true }, 'Enviando'],
  [{ ...calm, syncing: true, pending: 1 }, 'Enviando'],
  [
    { ...calm, failed: true, pending: 2 },
    'Sem conexão. 2 mudanças guardadas no celular',
  ],
  [{ ...calm, failed: true }, 'Sem conexão. Nada esperando para enviar'],
  [
    { ...calm, refused: 1, pending: 1 },
    'O servidor recusou 1 item. Ele continua no celular',
  ],
])('of %o is "%s"', (situation, text) => {
  expect(describeSync(situation, now)).toBe(text);
});
