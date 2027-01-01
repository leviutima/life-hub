import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/shared/ui';
import { talk } from '../api/talk';

const BARS = 28;
const EVERY_MS = 80;
const LOWEST = 3;
const HIGHEST = 28;

export function Waves() {
  const theme = useTheme();
  const [levels, setLevels] = useState(() => Array<number>(BARS).fill(0));
  useEffect(() => {
    const timer = setInterval(
      () =>
        setLevels((seen) => [
          ...seen.slice(1),
          Math.max(0, talk.levelSnapshot()),
        ]),
      EVERY_MS,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.waves}
    >
      {levels.map((level, index) => (
        <View
          key={index}
          style={[
            styles.bar,
            {
              height: LOWEST + level * (HIGHEST - LOWEST),
              backgroundColor: theme.foreground,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  waves: {
    flex: 1,
    height: HIGHEST,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bar: { width: 3, borderRadius: 1.5 },
});
