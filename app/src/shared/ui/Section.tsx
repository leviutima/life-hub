import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card } from './Card';
import type { IconProps } from './icons';
import { Rows } from './Rows';
import { Text } from './Text';
import { useTheme, type Accent } from './theme';

interface HeaderProps {
  title: string;
  count?: number | string;
  badge?: { icon: (props: IconProps) => ReactNode; accent: Accent };
  action?: { label: string; onPress: () => void };
}

export function SectionHeader({ title, count, badge, action }: HeaderProps) {
  return (
    <View style={styles.header}>
      {badge && <SectionBadge {...badge} />}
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

function SectionBadge({
  icon: Icon,
  accent,
}: NonNullable<HeaderProps['badge']>) {
  const { strong, soft } = useTheme().accents[accent];
  return (
    <View style={[styles.badge, { backgroundColor: soft }]}>
      <Icon color={strong} size={18} />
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
  badge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
