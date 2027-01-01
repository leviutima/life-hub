import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import {
  isDayOff,
  momentOfRoutine,
  routineOf,
  useDaysOff,
  useHabitChecks,
  useHabits,
  useHabitSkips,
} from '@/entities/habit';
import { RoutineRow } from '@/features/follow-routine';
import { timeOf, useNow, type Day } from '@/shared/lib';
import { HabitIcon, Section, Text } from '@/shared/ui';

const CHECK_MS = 30_000;

interface Props {
  day: Day;
  today: Day;
}

export function RoutineCard({ day, today }: Props) {
  const router = useRouter();
  const habits = useHabits();
  const items = routineOf(habits, useHabitChecks(), useHabitSkips(), day);
  const off = isDayOff(useDaysOff(), day);
  const time = timeOf(useNow(CHECK_MS));
  if (habits.length === 0) {
    return null;
  }

  const isToday = day === today;
  const { now, next, anytime, forgotten } = momentOfRoutine(items, time);
  const rows = off
    ? []
    : isToday
      ? [
          ...(now ? [{ item: now, moment: 'Agora' }] : []),
          ...(next ? [{ item: next, moment: 'Depois' }] : []),
          ...anytime.map((item) => ({ item, moment: undefined })),
        ]
      : items.map((item) => ({ item, moment: undefined }));
  const note = off
    ? 'Dia de folga. Sem lembretes da rotina.'
    : items.length === 0
      ? 'Nada na rotina deste dia.'
      : rows.length === 0
        ? 'Rotina de hoje encerrada.'
        : isToday && forgotten > 0
          ? forgotten === 1
            ? '1 item de antes sem marcar.'
            : `${forgotten} itens de antes sem marcar.`
          : null;

  return (
    <Section
      title="Rotina"
      badge={{ icon: HabitIcon, accent: 'habit' }}
      action={{
        label: 'Ver tudo',
        onPress: () => router.push({ pathname: '/routine', params: { day } }),
      }}
    >
      {rows.map(({ item, moment }) => (
        <RoutineRow
          key={item.habit.id}
          item={item}
          day={day}
          today={today}
          moment={moment}
        />
      ))}
      {note && (
        <Text key="note" tone="mutedForeground" style={styles.note}>
          {note}
        </Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({ note: { paddingVertical: 10 } });
