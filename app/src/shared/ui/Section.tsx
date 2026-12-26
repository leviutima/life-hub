import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';

interface Props {
  title: string;
  count?: number;
  action?: { label: string; onPress: () => void };
  children?: ReactNode;
}

export function Section({ title, count, action, children }: Props) {
  return (
    <View>
      <View style={styles.header}>
        <Text variant="heading" accessibilityRole="header">
          {title}
          {count !== undefined && (
            <Text variant="heading" tone="mutedForeground">{`  ${count}`}</Text>
          )}
        </Text>
        {action && (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={action.onPress}
          >
            <Text variant="small" medium tone="mutedForeground">
              {action.label}
            </Text>
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
