import { View } from 'react-native';
import {
  challengeOf,
  isActiveWeek,
  useImpulseDays,
  useImpulseEntries,
  weekStartOf,
} from '@/entities/impulse';
import { addDays, useToday } from '@/shared/lib';
import { Card, Text } from '@/shared/ui';
import { describeChallenge } from '../model/describe-challenge';

export function ChallengeCard() {
  const today = useToday();
  const entries = useImpulseEntries();
  const days = useImpulseDays();
  const start = weekStartOf(today);
  const last = addDays(start, -7);
  const { title, detail } = describeChallenge(
    challengeOf(entries, days, start, today),
  );
  const lastDone =
    isActiveWeek(entries, days, last) &&
    challengeOf(entries, days, last, today).state === 'done';
  return (
    <Card>
      <View>
        <Text variant="small" tone="mutedForeground">
          Desafio da semana
        </Text>
        <Text variant="heading">{title}</Text>
        <Text tone="mutedForeground">{detail}</Text>
      </View>
      {lastDone && (
        <Text variant="small" medium>
          O da semana passada você cumpriu.
        </Text>
      )}
    </Card>
  );
}
