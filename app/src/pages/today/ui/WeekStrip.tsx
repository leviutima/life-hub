import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatLongDay,
  monthDayOf,
  weekdayOf,
  WEEKDAYS_SHORT,
  type Day,
} from '@/shared/lib';
import { Card, Text, useTheme } from '@/shared/ui';
import type { WeekDay } from '../model/day-plan';

interface Props {
  week: readonly WeekDay[];
  today: Day;
  selected: Day;
  onSelect: (day: Day) => void;
}

export function WeekStrip({ week, today, selected, onSelect }: Props) {
  const theme = useTheme();
  return (
    <Card style={styles.card}>
      {week.map(({ day, busy }) => {
        const chosen = day === selected;
        const tone = chosen ? 'background' : 'foreground';
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityLabel={[
              day === today && 'Hoje',
              formatLongDay(day),
              busy && 'com tarefas',
            ]
              .filter(Boolean)
              .join(', ')}
            accessibilityState={{ selected: chosen }}
            onPress={() => onSelect(day)}
            style={({ pressed }) => [
              styles.day,
              chosen
                ? { backgroundColor: theme.foreground }
                : pressed && { backgroundColor: theme.subtleHover },
              day === today && !chosen && { borderColor: theme.border },
            ]}
          >
            <Text variant="small" tone={tone} maxFontSizeMultiplier={1.1}>
              {WEEKDAYS_SHORT[weekdayOf(day)]}
            </Text>
            <Text variant="heading" tone={tone} maxFontSizeMultiplier={1.1}>
              {monthDayOf(day)}
            </Text>
            <View
              style={[
                styles.dot,
                busy && {
                  backgroundColor: chosen
                    ? theme.background
                    : theme.accents.task.strong,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 0,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  day: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: 14,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
