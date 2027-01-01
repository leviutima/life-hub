import { StyleSheet, View } from 'react-native';
import type { Item } from '@/entities/conversation';
import { Text, useTheme } from '@/shared/ui';

export function ItemList({ items }: { items: readonly Item[] }) {
  const theme = useTheme();
  return (
    <View>
      {items.map(({ title, detail, done }, index) => (
        <View
          key={index}
          accessible
          accessibilityLabel={[title, detail, done && 'feito']
            .filter(Boolean)
            .join(', ')}
          style={[
            styles.item,
            { borderColor: theme.border },
            index === 0 && styles.first,
          ]}
        >
          <Text
            tone={done ? 'mutedForeground' : 'foreground'}
            style={[styles.title, done && styles.done]}
          >
            {title}
          </Text>
          {detail !== '' && (
            <Text tone="mutedForeground" style={styles.detail}>
              {detail}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  first: { borderTopWidth: 0 },
  title: { flexShrink: 1 },
  detail: { flexShrink: 1, textAlign: 'right' },
  done: { textDecorationLine: 'line-through' },
});
