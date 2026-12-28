import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from './Text';
import { useTheme } from './theme';

const SIZE = 76;
const STROKE = 8;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

interface Props {
  label: string;
  done: number;
  total: number;
  text?: string;
}

export function Ring({ label, done, total, text }: Props) {
  const theme = useTheme();
  const filled = total === 0 ? 0 : Math.min(1, done / total) * LENGTH;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={styles.ring}
    >
      <Svg width={SIZE} height={SIZE} style={styles.circle}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={theme.subtleHover}
          strokeWidth={STROKE}
          fill="none"
        />
        {filled > 0 && (
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={theme.foreground}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={[filled, LENGTH]}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            fill="none"
          />
        )}
      </Svg>
      <Text variant="heading" maxFontSizeMultiplier={1.1}>
        {text ?? `${done}/${total}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: { position: 'absolute' },
});
