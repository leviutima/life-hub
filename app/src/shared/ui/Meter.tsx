import { StyleSheet, View } from 'react-native';
import { useTheme } from './theme';

export function Meter({ label, percent }: { label: string; percent: number }) {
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
          { width: `${value}%`, backgroundColor: theme.foreground },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
