import { StyleSheet, View, type ViewProps } from 'react-native';
import { radius, useTheme } from './theme';

export function Card({ style, ...props }: ViewProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        { borderColor: theme.border, backgroundColor: theme.background },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.md, padding: 16, gap: 12 },
});
