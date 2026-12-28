import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { dayOf, formatDay, timeOf, type Day } from '@/shared/lib';
import { Text } from '@/shared/ui';
import type { ImpulseEntry } from '../model/impulse';

export function EntryRow({
  entry,
  today,
}: {
  entry: ImpulseEntry;
  today: Day;
}) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre o registro"
      onPress={() =>
        router.push({ pathname: '/urge/[id]', params: { id: entry.id } })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.title}>{describeOutcome(entry)}</Text>
      <Text variant="small" tone="mutedForeground">
        {`${formatDay(dayOf(entry.at), today)}, ${timeOf(entry.at)}`}
      </Text>
    </Pressable>
  );
}

function describeOutcome({ outcome, free }: ImpulseEntry): string {
  if (outcome === null) {
    return 'Sem resposta';
  }
  if (outcome === 'resisted') {
    return 'Passou';
  }
  return free ? 'Dia livre' : 'Cedi';
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pressed: { opacity: 0.6 },
  title: { flex: 1 },
});
