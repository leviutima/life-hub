import { expect, it } from 'vitest';
import { ApiError, UnreachableError } from '@/shared/api/http';
import { powerErrorMessage } from './power-message';

it.each([
  [new ApiError(409, 'computer_offline'), 'desligado'],
  [new ApiError(404, 'command_not_found'), 'cancelar'],
  [new ApiError(403, 'forbidden'), 'permissão'],
  [new ApiError(500, 'unknown'), 'não aceitou'],
  [new UnreachableError(), 'Não sei se o pedido chegou'],
  [new Error('other'), 'Tente de novo'],
])('explains %s', (error, text) => {
  expect(powerErrorMessage(error)).toContain(text);
});
