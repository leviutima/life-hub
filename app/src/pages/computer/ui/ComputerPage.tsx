import { useIsFocused } from 'expo-router';
import { View } from 'react-native';
import {
  powerProblemOf,
  powerStatusOf,
  useComputer,
  type Computer,
} from '@/entities/computer';
import { PowerControls, problems } from '@/features/control-power';
import { useNow } from '@/shared/lib';
import { useSession } from '@/shared/session';
import { Alert, Card, ConnectionAlert, Screen, Text } from '@/shared/ui';
import { describeStatus } from './describe-status';
import { RecentCommands } from './RecentCommands';

export function ComputerPage() {
  const { data, error } = useComputer(useIsFocused());
  return (
    <Screen
      back
      title="Computador"
      subtitle={data?.name ?? undefined}
      loading={!data && !error}
    >
      {error && <ConnectionAlert error={error} />}
      {data && <ComputerDetails computer={data} reachable={!error} />}
    </Screen>
  );
}

function ComputerDetails({
  computer,
  reachable,
}: {
  computer: Computer;
  reachable: boolean;
}) {
  const now = useNow();
  const { canControlPower } = useSession();
  const status = powerStatusOf(computer, now);
  const problem = powerProblemOf(computer, now);
  const { title, detail } = describeStatus(status, computer, now);
  return (
    <>
      {reachable && problem && (
        <Alert tone="error" title={problems[problem].title}>
          {problems[problem].text}
        </Alert>
      )}
      <Card>
        <View accessibilityLiveRegion="polite">
          <Text variant="value" tone={reachable ? 'foreground' : 'disabled'}>
            {title}
          </Text>
          <Text tone="mutedForeground">
            {reachable ? detail : 'Última situação conhecida'}
          </Text>
        </View>
        <PowerControls
          status={status}
          allowed={canControlPower}
          reachable={reachable}
        />
      </Card>
      <RecentCommands commands={computer.recentCommands} now={now} />
    </>
  );
}
