import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { areaName } from '@/entities/area';
import {
  daysBetween,
  formatAmount,
  formatPercent,
  type Day,
} from '@/shared/lib';
import { Card, Meter, Text } from '@/shared/ui';
import {
  progressOf,
  type CountedBook,
  type Goal,
  type GoalProgress,
  type LinkedTask,
} from '../model/goal';

interface Props {
  goal: Goal;
  tasks: readonly LinkedTask[];
  books: readonly CountedBook[];
  today: Day;
}

export function GoalCard({ goal, tasks, books, today }: Props) {
  const router = useRouter();
  const progress = progressOf(goal, tasks, books);
  const details = [
    goal.doneAt
      ? 'Alcançada'
      : goal.deadline && describeDeadline(goal.deadline, today),
    areaName(goal.area),
  ].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre a meta"
      onPress={() =>
        router.push({ pathname: '/goal/[id]', params: { id: goal.id } })
      }
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card>
        <View style={styles.header}>
          <View style={styles.title}>
            <Text variant="heading" numberOfLines={2}>
              {goal.title}
            </Text>
            {details.length > 0 && (
              <Text variant="small" tone="mutedForeground">
                {details.join(' · ')}
              </Text>
            )}
          </View>
          <Text variant="value">
            {formatPercent(Math.floor(progress.percent))}
          </Text>
        </View>
        <Meter label={goal.title} percent={progress.percent} accent="goal" />
        <Text variant="small" tone="mutedForeground">
          {describeProgress(progress)}
        </Text>
      </Card>
    </Pressable>
  );
}

export function describeProgress({ done, total, unit }: GoalProgress): string {
  return total === 0
    ? 'Nenhuma tarefa ligada ainda'
    : `${formatAmount(done)} de ${formatAmount(total)} ${unit}`.trim();
}

function describeDeadline(deadline: Day, today: Day): string {
  const days = daysBetween(today, deadline);
  if (days === 0) {
    return 'Termina hoje';
  }
  const amount = Math.abs(days) === 1 ? '1 dia' : `${Math.abs(days)} dias`;
  return days > 0
    ? `${Math.abs(days) === 1 ? 'Falta' : 'Faltam'} ${amount}`
    : `Passou há ${amount}`;
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
});
