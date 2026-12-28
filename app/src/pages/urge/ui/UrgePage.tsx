import { useLocalSearchParams } from 'expo-router';
import { isPausing, useImpulse, useImpulseEntry } from '@/entities/impulse';
import { useNow } from '@/shared/lib';
import { Screen, Text } from '@/shared/ui';
import { AnswerForm } from './AnswerForm';
import { PauseView } from './PauseView';

export function UrgePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entry = useImpulseEntry(id);
  const impulse = useImpulse(entry?.impulseId);
  const now = useNow();
  if (!entry || !impulse) {
    return (
      <Screen back title="Registro">
        <Text tone="mutedForeground">Este registro não existe mais.</Text>
      </Screen>
    );
  }
  return isPausing(entry, now) ? (
    <Screen back title="Respira" subtitle={impulse.title}>
      <PauseView entry={entry} impulse={impulse} now={now} />
    </Screen>
  ) : (
    <Screen back title="Como foi?" subtitle={impulse.title}>
      <AnswerForm key={entry.id} entry={entry} impulse={impulse} />
    </Screen>
  );
}
