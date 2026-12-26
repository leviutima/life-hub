import { StyleSheet, Switch, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from './theme';

interface Props {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ label, hint, value, onChange }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text medium>{label}</Text>
        {hint && (
          <Text variant="small" tone="mutedForeground">
            {hint}
          </Text>
        )}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        thumbColor={theme.background}
        trackColor={{ true: theme.foreground, false: theme.disabled }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  text: { flex: 1 },
});
