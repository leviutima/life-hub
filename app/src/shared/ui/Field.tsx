import { createContext, use, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ErrorIcon } from './icons';
import { Text } from './Text';
import { useTheme } from './theme';

interface FieldState {
  label: string;
  error?: string;
}

const FieldContext = createContext<FieldState | null>(null);

export const useField = () => use(FieldContext);

interface Props extends FieldState {
  hint?: string;
  children: ReactNode;
}

export function Field({ label, hint, error, children }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text variant="small" medium>
        {label}
      </Text>
      <FieldContext value={{ label, error }}>{children}</FieldContext>
      {hint && (
        <Text variant="small" tone="mutedForeground">
          {hint}
        </Text>
      )}
      {error && (
        <View style={styles.error} accessibilityLiveRegion="polite">
          <ErrorIcon color={theme.foreground} size={16} />
          <Text variant="small" style={styles.grow}>
            {error}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  error: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  grow: { flex: 1 },
});
