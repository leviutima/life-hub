import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { IconProps } from './icons';
import { useTheme } from './theme';

interface Props {
  icon: (props: IconProps) => ReactNode;
  label: string;
  filled?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function IconButton({
  icon: Icon,
  label,
  filled = false,
  disabled = false,
  onPress,
}: Props) {
  const theme = useTheme();
  const color = disabled
    ? theme.disabled
    : filled
      ? theme.background
      : theme.mutedForeground;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        filled && {
          backgroundColor: disabled ? theme.subtle : theme.foreground,
        },
        pressed && styles.pressed,
      ]}
    >
      <Icon color={color} size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
});
