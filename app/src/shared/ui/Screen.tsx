import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { useTheme } from './theme';

interface Props {
  title: string;
  subtitle?: string;
  loading?: boolean;
  children: ReactNode;
}

export function Screen({ title, subtitle, loading, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: theme.background, paddingTop: insets.top },
      ]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text tone="mutedForeground">{subtitle}</Text>}
        </View>
        {loading ? (
          <ActivityIndicator
            accessibilityLabel="Carregando"
            color={theme.mutedForeground}
            style={styles.loading}
          />
        ) : (
          children
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 16, gap: 16 },
  loading: { marginTop: 48 },
});
