import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import {
  closeDay,
  dayToClose,
  useImpulseDays,
  useImpulseEntries,
  useImpulses,
} from '@/entities/impulse';
import { formatDay, useToday } from '@/shared/lib';
import { Button, Card, Text } from '@/shared/ui';

export function CloseDayCard() {
  const router = useRouter();
  const today = useToday();
  const day = dayToClose(
    useImpulses(),
    useImpulseEntries(),
    useImpulseDays(),
    today,
  );
  if (day === null) {
    return null;
  }
  return (
    <Card>
      <View>
        <Text variant="heading">{`Fechar o dia: ${formatDay(day, today).toLowerCase()}`}</Text>
        <Text tone="mutedForeground">Ficou dentro das suas regras?</Text>
      </View>
      <View style={styles.actions}>
        <Button style={styles.action} onPress={() => closeDay(day)}>
          Sim
        </Button>
        <Button
          variant="secondary"
          style={styles.action}
          onPress={() => router.push({ pathname: '/urge', params: { day } })}
        >
          Cedi
        </Button>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
