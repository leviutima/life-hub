import { useNow } from '@/shared/lib';
import { synchronizer, useRecordsState, useSyncState } from '@/shared/records';
import { Button, Card, Text } from '@/shared/ui';
import { describeSync } from '../model/describe-sync';

const CLOCK_MS = 10_000;

export function SyncCard() {
  const now = useNow(CLOCK_MS);
  const { pending } = useRecordsState();
  const { error, refused, syncing, syncedAt } = useSyncState();
  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        Seus dados
      </Text>
      <Text tone="mutedForeground" accessibilityLiveRegion="polite">
        {describeSync(
          { pending, refused, syncing, syncedAt, failed: error !== null },
          Math.max(now, syncedAt ?? 0),
        )}
      </Text>
      {error && (
        <Button
          variant="secondary"
          loading={syncing}
          onPress={() => void synchronizer.sync()}
        >
          Tentar agora
        </Button>
      )}
    </Card>
  );
}
