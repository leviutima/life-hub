import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatPercent } from '@/shared/lib';
import { Meter, Text } from '@/shared/ui';
import {
  progressOf,
  type CountedBook,
  type Goal,
  type LinkedTask,
} from '../model/goal';

interface Props {
  goal: Goal;
  tasks: readonly LinkedTask[];
  books: readonly CountedBook[];
}

export function GoalRow({ goal, tasks, books }: Props) {
  const router = useRouter();
  const { percent } = progressOf(goal, tasks, books);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre a meta"
      onPress={() =>
        router.push({ pathname: '/goal/[id]', params: { id: goal.id } })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.line}>
        <Text numberOfLines={2} style={styles.title}>
          {goal.title}
        </Text>
        <Text medium>{formatPercent(Math.floor(percent))}</Text>
      </View>
      <Meter label={goal.title} percent={percent} accent="goal" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, justifyContent: 'center', gap: 8, paddingVertical: 10 },
  pressed: { opacity: 0.6 },
  line: { flexDirection: 'row', gap: 12 },
  title: { flex: 1 },
});
