import { Pressable, StyleSheet, View } from 'react-native';
import { ForwardIcon, Text, useTheme } from '@/shared/ui';
import type { Impulse } from '../model/impulse';

interface Props {
  impulse: Impulse;
  detail: string;
  hint: string;
  onPress: () => void;
}

export function ImpulseRow({ impulse, detail, hint, onPress }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text medium numberOfLines={2}>
          {impulse.title}
        </Text>
        <Text variant="small" tone="mutedForeground">
          {detail}
        </Text>
      </View>
      <ForwardIcon color={theme.mutedForeground} size={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1 },
});
