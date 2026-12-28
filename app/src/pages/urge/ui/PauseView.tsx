import { StyleSheet, View } from 'react-native';
import {
  impulseEntries,
  type Impulse,
  type ImpulseEntry,
  type Outcome,
} from '@/entities/impulse';
import { Alert, Button, Card, Meter, Section, Text } from '@/shared/ui';
import { countdownOf } from '../model/countdown';

interface Props {
  entry: ImpulseEntry;
  impulse: Impulse;
  now: number;
}

export function PauseView({ entry, impulse, now }: Props) {
  const { text, percent } = countdownOf(
    Date.parse(entry.at),
    Date.parse(entry.pauseUntil ?? entry.at),
    now,
  );
  const answer = (outcome: Outcome) =>
    impulseEntries.update(entry.id, { outcome });
  return (
    <>
      {entry.free && (
        <Alert title="Hoje é dia livre">
          Se quiser, pode. Não conta como recaída.
        </Alert>
      )}
      <Card>
        <Text variant="value">{text}</Text>
        <Meter label="Tempo da pausa" percent={percent} />
        <Text tone="mutedForeground">
          A vontade costuma subir e depois baixar. Você não precisa decidir
          agora.
        </Text>
      </Card>
      {impulse.reason.trim() !== '' && (
        <Card>
          <Text variant="small" tone="mutedForeground">
            Por que você quer vencer
          </Text>
          <Text variant="heading">{impulse.reason}</Text>
        </Card>
      )}
      {impulse.alternatives.length > 0 && (
        <Section title="Faça uma destas agora">
          {impulse.alternatives.map((alternative) => (
            <Text key={alternative} style={styles.alternative}>
              {alternative}
            </Text>
          ))}
        </Section>
      )}
      <View style={styles.actions}>
        <Button style={styles.action} onPress={() => answer('resisted')}>
          Passou
        </Button>
        <Button
          variant="secondary"
          style={styles.action}
          onPress={() => answer('gave_in')}
        >
          Cedi
        </Button>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  alternative: { paddingVertical: 12 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1 },
});
