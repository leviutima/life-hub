import { StyleSheet, View, type ViewProps } from 'react-native';
import { radius, useTheme } from './theme';

interface Props extends ViewProps {
  content?: 'text' | 'fields' | 'rows';
}

export function Card({ content = 'text', style, ...props }: Props) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.card,
        contents[content],
        { backgroundColor: theme.card, boxShadow: theme.shadow },
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, paddingHorizontal: 16 },
});

const contents = StyleSheet.create({
  text: { paddingVertical: 16, gap: 12 },
  fields: { paddingVertical: 16, gap: 20 },
  rows: { paddingVertical: 8 },
});
