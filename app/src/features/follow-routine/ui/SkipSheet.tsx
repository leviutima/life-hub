import { StyleSheet, View } from 'react-native';
import { SKIP_REASONS, skipHabit, type Habit } from '@/entities/habit';
import type { Day } from '@/shared/lib';
import { Button, Sheet, Text } from '@/shared/ui';

interface Props {
  habit: Habit;
  day: Day;
  open: boolean;
  onClose: () => void;
}

export function SkipSheet({ habit, day, open, onClose }: Props) {
  return (
    <Sheet open={open} label="Por que pulou?" onClose={onClose}>
      <View>
        <Text variant="heading" accessibilityRole="header">
          Por que pulou?
        </Text>
        <Text tone="mutedForeground">{habit.title}</Text>
      </View>
      <View style={styles.reasons}>
        {SKIP_REASONS.map(({ id, name }) => (
          <Button
            key={id}
            variant="secondary"
            onPress={() => {
              skipHabit(habit.id, day, id);
              onClose();
            }}
          >
            {name}
          </Button>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ reasons: { gap: 8 } });
