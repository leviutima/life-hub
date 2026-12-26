import { formatAgo } from '@/shared/lib/format';

interface SyncSituation {
  pending: number;
  refused: number;
  syncing: boolean;
  syncedAt: number | null;
  failed: boolean;
}

export function waitingText(pending: number): string {
  return pending === 1
    ? '1 mudança guardada no celular'
    : `${pending} mudanças guardadas no celular`;
}

export function describeSync(
  { pending, refused, syncing, syncedAt, failed }: SyncSituation,
  now: number,
): string {
  if (failed) {
    return pending > 0
      ? `Sem conexão. ${waitingText(pending)}`
      : 'Sem conexão. Nada esperando para enviar';
  }
  if (refused > 0) {
    return refused === 1
      ? 'O servidor recusou 1 item. Ele continua no celular'
      : `O servidor recusou ${refused} itens. Eles continuam no celular`;
  }
  if (syncedAt === null || (syncing && pending > 0)) {
    return 'Enviando';
  }
  return `Tudo salvo no servidor, ${formatAgo(new Date(syncedAt).toISOString(), now)}`;
}
