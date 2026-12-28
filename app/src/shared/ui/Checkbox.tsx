import { Pressable, StyleSheet, View } from 'react-native';
import { CheckIcon } from './icons';
import { useTheme, type Accent } from './theme';

interface Props {
  label: string;
  checked: boolean;
  accent?: Accent;
  onPress: () => void;
}

export function Checkbox({ label, checked, accent, onPress }: Props) {
  const theme = useTheme();
  const filled = accent ? theme.accents[accent].strong : theme.foreground;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={styles.target}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.box,
            {
              borderColor: checked ? filled : theme.mutedForeground,
              backgroundColor: checked
                ? filled
                : pressed
                  ? theme.subtleHover
                  : 'transparent',
            },
          ]}
        >
          {checked && <CheckIcon color={theme.background} size={16} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: 24,
    height: 24,
    borderWidth: 1.5,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
