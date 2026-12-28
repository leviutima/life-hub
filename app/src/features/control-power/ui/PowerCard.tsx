import { View } from 'react-native';
import {
  describeStatus,
  powerProblemOf,
  powerStatusOf,
  type Computer,
} from '@/entities/computer';
import { useNow } from '@/shared/lib';
import { useSession } from '@/shared/session';
import { Alert, Card, Text } from '@/shared/ui';
import { problems } from '../model/power-message';
import { PowerControls } from './PowerControls';

interface Props {
  computer: Computer;
  reachable: boolean;
}

export function PowerCard({ computer, reachable }: Props) {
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
    </>
  );
}
