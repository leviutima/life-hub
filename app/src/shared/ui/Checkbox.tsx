import { Pressable, StyleSheet, View } from 'react-native';
import { CheckIcon } from './icons';
import { useTheme } from './theme';

interface Props {
  label: string;
  checked: boolean;
  onPress: () => void;
}

export function Checkbox({ label, checked, onPress }: Props) {
  const theme = useTheme();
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
              borderColor: checked ? theme.foreground : theme.mutedForeground,
              backgroundColor: checked
                ? theme.foreground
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
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
