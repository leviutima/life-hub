import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  blocksOf,
  isDayOff,
  routineOf,
  useDaysOff,
  useHabitChecks,
  useHabits,
  useHabitSkips,
} from '@/entities/habit';
import { DayOffCard, RoutineRow } from '@/features/follow-routine';
import { QuickAdd } from '@/features/quick-add';
import { formatLongDay, useToday } from '@/shared/lib';
import { Button, Screen, Section, Text } from '@/shared/ui';

export function RoutinePage() {
  const router = useRouter();
  const today = useToday();
  const { day = today } = useLocalSearchParams<{ day?: string }>();
  const items = routineOf(useHabits(), useHabitChecks(), useHabitSkips(), day);
  const dayOff = isDayOff(useDaysOff(), day);
  return (
    <Screen
      back
      title="Rotina"
      subtitle={formatLongDay(day)}
      floating={<QuickAdd initialKind="habit" />}
    >
      <DayOffCard day={day} today={today} />
      {items.length === 0 && (
        <Text tone="mutedForeground">
          Nada na rotina deste dia. Toque no + para criar um hábito.
        </Text>
      )}
      {blocksOf(items).map(({ title, items: inBlock }) => (
        <Section
          key={title}
          title={title}
          count={`${inBlock.filter(({ state }) => state === 'done').length} de ${inBlock.length}`}
        >
          {inBlock.map((item) => (
            <RoutineRow
              key={item.habit.id}
              item={item}
              day={day}
              today={today}
              dayOff={dayOff}
            />
          ))}
        </Section>
      ))}
      <Button variant="ghost" onPress={() => router.push('/habits')}>
        Ver todos os hábitos
      </Button>
    </Screen>
  );
}
