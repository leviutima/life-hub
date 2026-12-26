import type { Computer, PowerAction } from '@/entities/computer/model/computer';
import type { PowerStatus } from '@/entities/computer/model/power-status';
import { formatAgo, formatDuration } from '@/shared/lib/format';

const requests: Record<PowerAction, string> = {
  WAKE: 'Pedindo ao servidor que envie o sinal de ligar',
  SHUTDOWN: 'Esperando o computador receber o pedido',
  RESTART: 'Esperando o computador receber o pedido',
};

export function describeStatus(
  status: PowerStatus,
  { bootedAt, lastSeenAt }: Computer,
  now: number,
): { title: string; detail: string } {
  switch (status.kind) {
    case 'on':
      return {
        title: 'Ligado',
        detail: bootedAt
          ? `Há ${formatDuration(Math.max(0, now - Date.parse(bootedAt)) / 1000)}`
          : 'Respondendo agora',
      };
    case 'off':
      return lastSeenAt
        ? {
            title: 'Desligado',
            detail: `Último sinal ${formatAgo(lastSeenAt, now)}`,
          }
        : {
            title: 'Sem sinal',
            detail:
              'O programa do computador ainda não foi instalado, então não sei se ele está ligado',
          };
    case 'sending':
      return { title: 'Enviando pedido', detail: requests[status.action] };
    case 'counting':
      return {
        title: `${status.action === 'RESTART' ? 'Reinicia' : 'Desliga'} em ${status.secondsLeft} s`,
        detail: 'O Windows já avisou na tela do computador',
      };
    case 'starting':
      return {
        title: 'Ligando',
        detail: 'Sinal enviado. Pode levar cerca de um minuto',
      };
    case 'stopping':
      return { title: 'Desligando', detail: 'O Windows está fechando tudo' };
    case 'restarting':
      return { title: 'Reiniciando', detail: 'Pode levar alguns minutos' };
  }
}
