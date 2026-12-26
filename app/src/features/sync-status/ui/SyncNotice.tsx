import { useRecordsState, useSyncState } from '@/shared/records';
import { Alert, Text } from '@/shared/ui';
import { waitingText } from '../model/describe-sync';

export function SyncNotice() {
  const { pending, storageFailed } = useRecordsState();
  const { error } = useSyncState();
  if (storageFailed) {
    return (
      <Alert tone="error" title="O celular não conseguiu guardar">
        Veja se há espaço livre. O que você mudar agora pode se perder.
      </Alert>
    );
  }
  return error && pending > 0 ? (
    <Text variant="small" tone="mutedForeground">
      {`Sem conexão com o servidor. ${waitingText(pending)}.`}
    </Text>
  ) : null;
}
