import { HabitRow, useHabitChecks, useHabits } from '@/entities/habit';
import { useToday } from '@/shared/lib';
import { Screen, Section, Text } from '@/shared/ui';

export function HabitsPage() {
  const today = useToday();
  const habits = useHabits();
  const checks = useHabitChecks();
  const active = habits.filter(({ archived }) => !archived);
  const paused = habits.filter(({ archived }) => archived);
  return (
    <Screen back title="Hábitos">
      {habits.length === 0 && (
        <Text tone="mutedForeground">
          Nenhum hábito ainda. Na tela Hoje, toque no + e escolha Hábito.
        </Text>
      )}
      {active.length > 0 && (
        <Section title="Ativos" count={active.length}>
          {active.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              checks={checks}
              today={today}
            />
          ))}
        </Section>
      )}
      {paused.length > 0 && (
        <Section title="Pausados" count={paused.length}>
          {paused.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              checks={checks}
              today={today}
            />
          ))}
        </Section>
      )}
    </Screen>
  );
}
