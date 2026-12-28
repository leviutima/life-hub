import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { IconProps } from './icons';
import { Text } from './Text';
import { radius, useTheme, type Accent } from './theme';

interface Props extends Omit<PressableProps, 'children' | 'style'> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  accent?: Accent;
  loading?: boolean;
  icon?: (props: IconProps) => ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  children,
  variant = 'primary',
  accent,
  loading = false,
  disabled,
  icon: Icon,
  style,
  ...props
}: Props) {
  const theme = useTheme();
  const blocked = Boolean(disabled) || loading;
  const primary = variant === 'primary';
  const tone = blocked ? 'disabled' : primary ? 'background' : 'foreground';
  const background = (pressed: boolean) => {
    if (blocked) {
      return variant === 'ghost' ? 'transparent' : theme.subtle;
    }
    if (primary) {
      return accent ? theme.accents[accent].strong : theme.foreground;
    }
    return pressed
      ? theme.border
      : variant === 'ghost'
        ? 'transparent'
        : theme.subtleHover;
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: background(pressed),
          borderColor:
            variant === 'ghost' || (primary && !blocked)
              ? 'transparent'
              : theme.border,
          opacity: primary && pressed ? 0.8 : 1,
        },
        style,
      ]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={theme.disabled} />
      ) : (
        Icon && <Icon color={theme[tone]} size={18} />
      )}
      <Text medium tone={tone}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radius.md,
  },
});
