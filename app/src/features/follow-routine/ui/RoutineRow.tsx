import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  skipReasonName,
  toggleHabit,
  unskipHabit,
  type RoutineItem,
} from '@/entities/habit';
import type { Day } from '@/shared/lib';
import { Checkbox, Text } from '@/shared/ui';
import { SkipSheet } from './SkipSheet';

interface Props {
  item: RoutineItem;
  day: Day;
  today: Day;
  dayOff?: boolean;
  moment?: string;
}

export function RoutineRow({
  item,
  day,
  today,
  dayOff = false,
  moment,
}: Props) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const { habit, state, reason } = item;
  const canSkip = day <= today && state === 'open' && !dayOff;
  const details = [
    moment,
    habit.time,
    reason && `Pulou: ${skipReasonName(reason).toLowerCase()}`,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <View style={styles.row}>
      {day <= today ? (
        <Checkbox
          label={habit.title}
          checked={state === 'done'}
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
        <Text
          numberOfLines={2}
          tone={state === 'skipped' ? 'mutedForeground' : 'foreground'}
        >
          {habit.title}
        </Text>
        {details !== '' && (
          <Text variant="small" tone="mutedForeground">
            {details}
          </Text>
        )}
      </Pressable>
      {(canSkip || state === 'skipped') && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            state === 'skipped'
              ? `Desfazer: ${habit.title}`
              : `Pulei: ${habit.title}`
          }
          onPress={() =>
            state === 'skipped' ? unskipHabit(habit.id, day) : setAsking(true)
          }
          style={styles.skip}
        >
          <Text variant="small" medium>
            {state === 'skipped' ? 'Desfazer' : 'Pulei'}
          </Text>
        </Pressable>
      )}
      <SkipSheet
        habit={habit}
        day={day}
        open={asking}
        onClose={() => setAsking(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginLeft: -12 },
  gap: { width: 48 },
  open: {
    flex: 1,
    minHeight: 52,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  skip: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingLeft: 12,
  },
});
