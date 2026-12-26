import type { PowerAction } from '@/entities/computer/model/computer';
import type { PowerProblem } from '@/entities/computer/model/power-status';
import { ApiError, UnreachableError } from '@/shared/api/http';

export const confirmations: Record<
  Exclude<PowerAction, 'WAKE'>,
  { title: string; description: string; confirm: string }
> = {
  SHUTDOWN: {
    title: 'Desligar o computador?',
    description:
      'O Windows espera 30 segundos e fecha tudo. O que não estiver salvo se perde.',
    confirm: 'Desligar',
  },
  RESTART: {
    title: 'Reiniciar o computador?',
    description:
      'O Windows espera 30 segundos, fecha tudo e liga de novo. O que não estiver salvo se perde.',
    confirm: 'Reiniciar',
  },
};

export const problems: Record<PowerProblem, { title: string; text: string }> = {
  refused: {
    title: 'O pedido não foi executado',
    text: 'O computador ou o servidor recusou a ação. Tente de novo.',
  },
  'no-answer': {
    title: 'O pedido venceu',
    text: 'Ninguém respondeu a tempo, então nada foi feito.',
  },
  'did-not-start': {
    title: 'O computador não deu sinal',
    text: 'O sinal de ligar foi enviado, mas ele não apareceu. Se faltou energia, ligue uma vez no botão.',
  },
  'did-not-stop': {
    title: 'O computador continua ligado',
    text: 'O Windows recebeu o pedido, mas não desligou.',
  },
};

const refusals: Record<string, string> = {
  command_in_progress: 'Já existe um pedido em andamento.',
  computer_already_on: 'O computador já está ligado.',
  computer_offline: 'O computador está desligado ou não responde.',
  command_not_found: 'Não deu mais tempo de cancelar.',
};

export function powerErrorMessage(error: unknown): string {
  if (error instanceof UnreachableError) {
    return 'Não sei se o pedido chegou: a conexão falhou no meio. Veja a situação antes de tentar de novo.';
  }
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Sua conta não tem permissão para isso.';
    }
    return refusals[error.code] ?? 'O servidor não aceitou o pedido.';
  }
  return 'Algo deu errado. Tente de novo.';
}
