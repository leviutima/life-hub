import { byDeadline, GoalCard, useGoals } from '@/entities/goal';
import { useTasks } from '@/entities/task';
import { SyncNotice } from '@/features/sync-status';
import { useToday } from '@/shared/lib';
import { Card, Screen, Section, Text } from '@/shared/ui';
import { View } from 'react-native';

export function GoalsPage() {
  const today = useToday();
  const tasks = useTasks();
  const goals = [...useGoals()].sort(byDeadline);
  const open = goals.filter(({ doneAt }) => !doneAt);
  const reached = goals.filter(({ doneAt }) => doneAt);
  return (
    <Screen title="Metas">
      <SyncNotice />
      {goals.length === 0 && (
        <Card>
          <Text variant="heading">Aonde você quer chegar?</Text>
          <Text tone="mutedForeground">
            Toque no + e escreva uma meta, como “ler 12 livros até 31/12”.
          </Text>
        </Card>
      )}
      {open.length > 0 && (
        <View style={{ gap: 12 }}>
          {open.map((goal) => (
            <GoalCard key={goal.id} goal={goal} tasks={tasks} today={today} />
          ))}
        </View>
      )}
      {reached.length > 0 && (
        <Section title="Alcançadas" count={reached.length}>
          <View style={{ gap: 12 }}>
            {reached.map((goal) => (
              <GoalCard key={goal.id} goal={goal} tasks={tasks} today={today} />
            ))}
          </View>
        </Section>
      )}
    </Screen>
  );
}
