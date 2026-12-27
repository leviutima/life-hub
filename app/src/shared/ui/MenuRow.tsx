import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ForwardIcon, type IconProps } from './icons';
import { Text } from './Text';
import { radius, useTheme } from './theme';

interface Props {
  icon: (props: IconProps) => ReactNode;
  title: string;
  detail?: string;
  onPress: () => void;
}

export function MenuRow({ icon: Icon, title, detail, onPress }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.icon, { backgroundColor: theme.subtleHover }]}>
        <Icon color={theme.foreground} />
      </View>
      <View style={styles.text}>
        <Text medium>{title}</Text>
        {detail && (
          <Text variant="small" tone="mutedForeground">
            {detail}
          </Text>
        )}
      </View>
      <ForwardIcon color={theme.mutedForeground} size={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.6 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
});
