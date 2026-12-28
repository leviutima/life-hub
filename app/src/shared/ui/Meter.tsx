import { StyleSheet, View } from 'react-native';
import { useTheme, type Accent } from './theme';

interface Props {
  label: string;
  percent: number;
  accent?: Accent;
}

export function Meter({ label, percent, accent }: Props) {
  const theme = useTheme();
  const value = Math.round(Math.min(100, Math.max(0, percent)));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={[styles.track, { backgroundColor: theme.subtleHover }]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${value}%`,
            backgroundColor: accent
              ? theme.accents[accent].strong
              : theme.foreground,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
