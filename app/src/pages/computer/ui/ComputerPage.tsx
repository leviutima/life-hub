import { useIsFocused } from 'expo-router';
import { useComputer } from '@/entities/computer';
import { PowerCard } from '@/features/control-power';
import { useNow } from '@/shared/lib';
import { ConnectionAlert, Screen } from '@/shared/ui';
import { RecentCommands } from './RecentCommands';

const CLOCK_MS = 5000;

export function ComputerPage() {
  const { data, error } = useComputer(useIsFocused());
  const now = useNow(CLOCK_MS);
  return (
    <Screen
      back
      title="Computador"
      subtitle={data?.name ?? undefined}
      loading={!data && !error}
    >
      {error && <ConnectionAlert error={error} />}
      {data && (
        <>
          <PowerCard computer={data} reachable={!error} />
          <RecentCommands commands={data.recentCommands} now={now} />
        </>
      )}
    </Screen>
  );
}
