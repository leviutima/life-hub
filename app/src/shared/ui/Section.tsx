import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from './Card';
import { Rows } from './Rows';
import { Text } from './Text';

interface HeaderProps {
  title: string;
  count?: number | string;
  action?: { label: string; onPress: () => void };
}

export function SectionHeader({ title, count, action }: HeaderProps) {
  return (
    <View style={styles.header}>
      <Text variant="heading" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {count !== undefined && (
        <Text variant="small" tone="mutedForeground">
          {count}
        </Text>
      )}
      {action && (
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={action.onPress}
        >
          <Text variant="small" medium>
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function Section({
  children,
  ...header
}: HeaderProps & { children?: ReactNode }) {
  return (
    <Card content="rows">
      <SectionHeader {...header} />
      <Rows>{children}</Rows>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: { flex: 1 },
});
