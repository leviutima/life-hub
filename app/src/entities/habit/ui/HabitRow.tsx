import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Day } from '@/shared/lib';
import { Checkbox, Text, useTheme } from '@/shared/ui';
import { toggleHabit, useDaysOff } from '../api/habits';
import {
  checkedDays,
  isDue,
  lastDays,
  streakOf,
  type Habit,
  type HabitCheck,
  type HabitDay,
} from '../model/habit';

const VISIBLE_DAYS = 7;

interface Props {
  habit: Habit;
  checks: readonly HabitCheck[];
  today: Day;
  day?: Day;
  showStreak?: boolean;
}

export function HabitRow({
  habit,
  checks,
  today,
  day = today,
  showStreak = true,
}: Props) {
  const router = useRouter();
  const checked = checkedDays(checks, habit.id);
  const daysOff = new Set(useDaysOff().map((off) => off.day));
  const details = habit.archived
    ? 'Pausado'
    : [
        habit.time,
        showStreak && describeStreak(streakOf(habit, checked, daysOff, today)),
      ]
        .filter(Boolean)
        .join(' · ');
  return (
    <View style={styles.row}>
      {day <= today && (isDue(habit, day) || checked.has(day)) ? (
        <Checkbox
          label={habit.title}
          checked={checked.has(day)}
          accent="habit"
          onPress={() => toggleHabit(habit.id, day)}
        />
      ) : (
        <View style={styles.gap} />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre o hábito"
        onPress={() =>
          router.push({ pathname: '/habit/[id]', params: { id: habit.id } })
        }
        style={styles.open}
      >
        <View style={styles.text}>
          <Text numberOfLines={2}>{habit.title}</Text>
          {details !== '' && (
            <Text variant="small" tone="mutedForeground">
              {details}
            </Text>
          )}
        </View>
        <Dots days={lastDays(habit, checked, daysOff, today, VISIBLE_DAYS)} />
      </Pressable>
    </View>
  );
}

function Dots({ days }: { days: HabitDay[] }) {
  const theme = useTheme();
  const { strong } = theme.accents.habit;
  const done = days.filter(({ state }) => state === 'done').length;
  return (
    <View
      accessible
      accessibilityLabel={`Feito em ${done} dos últimos ${days.length} dias`}
      style={styles.dots}
    >
      {days.map(({ day, state }) => (
        <View
          key={day}
          style={[
            styles.dot,
            {
              backgroundColor:
                state === 'done'
                  ? strong
                  : state === 'off'
                    ? theme.subtleHover
                    : 'transparent',
              borderColor:
                state === 'done'
                  ? strong
                  : state === 'off'
                    ? theme.subtleHover
                    : theme.disabled,
            },
          ]}
        />
      ))}
    </View>
  );
}

function describeStreak(streak: number): string {
  return streak === 0
    ? 'Comece hoje'
    : streak === 1
      ? '1 vez seguida'
      : `${streak} vezes seguidas`;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginLeft: -12 },
  gap: { width: 48 },
  open: {
    flex: 1,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  text: { flex: 1 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1 },
});
