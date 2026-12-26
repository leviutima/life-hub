import { Pressable, StyleSheet } from 'react-native';
import { CloseIcon } from './icons';
import { Text } from './Text';
import { useTheme } from './theme';

interface Props {
  children: string;
  selected?: boolean;
  onPress?: () => void;
  onRemove?: () => void;
}

export function Chip({ children, selected = false, onPress, onRemove }: Props) {
  const theme = useTheme();
  const tone = selected ? 'background' : 'foreground';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onRemove ? `Tirar ${children}` : children}
      accessibilityState={{ selected }}
      disabled={!onPress && !onRemove}
      hitSlop={4}
      onPress={onRemove ?? onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          borderColor: selected ? theme.foreground : theme.border,
          backgroundColor: selected
            ? theme.foreground
            : pressed
              ? theme.subtleHover
              : theme.background,
        },
      ]}
    >
      <Text variant="small" medium tone={tone}>
        {children}
      </Text>
      {onRemove && <CloseIcon color={theme[tone]} size={14} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 20,
  },
});
