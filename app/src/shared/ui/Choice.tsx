import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Chip } from './Chip';
import { Text } from './Text';

interface Props<T> {
  label?: string;
  options: readonly { value: T; label: string }[];
  isSelected: (value: T) => boolean;
  onSelect: (value: T) => void;
  children?: ReactNode;
}

export function Choice<T extends string | number | null>({
  label,
  options,
  isSelected,
  onSelect,
  children,
}: Props<T>) {
  return (
    <View style={styles.choice}>
      {label && (
        <Text variant="small" medium>
          {label}
        </Text>
      )}
      <View style={styles.options}>
        {options.map(({ value, label: text }) => (
          <Chip
            key={String(value)}
            selected={isSelected(value)}
            onPress={() => onSelect(value)}
          >
            {text}
          </Chip>
        ))}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { gap: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
