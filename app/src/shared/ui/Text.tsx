import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { useTheme, type Theme } from './theme';

interface Props extends TextProps {
  variant?: keyof typeof variants;
  tone?: Extract<
    keyof Theme,
    'foreground' | 'mutedForeground' | 'disabled' | 'background'
  >;
  medium?: boolean;
}

export function Text({
  variant = 'body',
  tone = 'foreground',
  medium,
  style,
  ...props
}: Props) {
  const theme = useTheme();
  return (
    <NativeText
      style={[
        styles.base,
        variants[variant],
        medium && styles.medium,
        { color: theme[tone] },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  base: { fontFamily: 'Inter', fontVariant: ['tabular-nums'] },
  medium: { fontWeight: '500' },
});

const variants = StyleSheet.create({
  title: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  value: { fontSize: 28, lineHeight: 36, fontWeight: '600' },
  heading: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 18 },
});
