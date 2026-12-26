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
      style={({ pressed }) => [
        styles.row,
        {
          borderColor: theme.border,
          backgroundColor: pressed ? theme.subtleHover : theme.background,
        },
      ]}
    >
      <Icon color={theme.foreground} />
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
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});
