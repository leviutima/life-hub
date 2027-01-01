import { useBooks } from '@/entities/book';
import { byDeadline, GoalCard, useGoals } from '@/entities/goal';
import { useTasks } from '@/entities/task';
import { QuickAdd } from '@/features/quick-add';
import { SyncNotice } from '@/features/sync-status';
import { useToday } from '@/shared/lib';
import { Card, Screen, SectionHeader, Text } from '@/shared/ui';

export function GoalsPage() {
  const today = useToday();
  const tasks = useTasks();
  const books = useBooks();
  const goals = [...useGoals()].sort(byDeadline);
  const open = goals.filter(({ doneAt }) => !doneAt);
  const reached = goals.filter(({ doneAt }) => doneAt);
  return (
    <Screen back title="Metas" floating={<QuickAdd initialKind="goal" />}>
      <SyncNotice />
      {goals.length === 0 && (
        <Card>
          <Text variant="heading">Aonde você quer chegar?</Text>
          <Text tone="mutedForeground">
            Toque no + e escreva uma meta, como “ler 12 livros até 31/12”.
          </Text>
        </Card>
      )}
      {open.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          tasks={tasks}
          books={books}
          today={today}
        />
      ))}
      {reached.length > 0 && (
        <SectionHeader title="Alcançadas" count={reached.length} />
      )}
      {reached.map((goal) => (
        <GoalCard
          key={goal.id}
          goal={goal}
          tasks={tasks}
          books={books}
          today={today}
        />
      ))}
    </Screen>
  );
}
