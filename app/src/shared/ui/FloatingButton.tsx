import { Pressable, StyleSheet } from 'react-native';
import { PlusIcon } from './icons';
import { useTheme } from './theme';

interface Props {
  label: string;
  onPress: () => void;
}

export function FloatingButton({ label, onPress }: Props) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.foreground, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <PlusIcon color={theme.background} size={26} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
