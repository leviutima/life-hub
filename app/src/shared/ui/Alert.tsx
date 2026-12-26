import { StyleSheet, View } from 'react-native';
import { ErrorIcon } from './icons';
import { Text } from './Text';
import { radius, useTheme } from './theme';

interface Props {
  title: string;
  children?: string;
  tone?: 'info' | 'error';
}

export function Alert({ title, children, tone = 'info' }: Props) {
  const theme = useTheme();
  const error = tone === 'error';
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion={error ? 'assertive' : 'polite'}
      style={[
        styles.alert,
        {
          backgroundColor: theme.subtle,
          borderColor: error ? theme.mutedForeground : 'transparent',
        },
      ]}
    >
      {error && <ErrorIcon color={theme.foreground} />}
      <View style={styles.text}>
        <Text medium>{title}</Text>
        {children && <Text tone="mutedForeground">{children}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  text: { flex: 1, gap: 2 },
});
