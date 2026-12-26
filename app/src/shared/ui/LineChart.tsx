import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import {
  linePath,
  nearestPoint,
  placePoints,
  type LinePoint,
} from '../lib/line-path';
import { Text } from './Text';
import { useTheme } from './theme';

const HEIGHT = 56;
const EDGE = 5;

interface Props {
  label: string;
  points: LinePoint[];
  from: number;
  to: number;
  maxGapMs: number;
  startLabel: string;
  endLabel: string;
  describe: (point: LinePoint) => string;
}

export function LineChart({
  label,
  points,
  from,
  to,
  maxGapMs,
  startLabel,
  endLabel,
  describe,
}: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [finger, setFinger] = useState<number | null>(null);
  const placed = placePoints(points, {
    width: Math.max(0, width - EDGE * 2),
    height: HEIGHT - EDGE * 2,
    from,
    to,
    max: 100,
    maxGapMs,
  }).map((point) => ({ ...point, x: point.x + EDGE, y: point.y + EDGE }));
  const touched = finger === null ? null : nearestPoint(placed, finger);
  const marked = touched ?? placed.at(-1);
  const peak = Math.max(0, ...placed.map(({ value }) => value));
  return (
    <View style={styles.chart}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${label}, máximo de ${Math.round(peak)}%`}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent }) => setFinger(nativeEvent.locationX)}
        onResponderMove={({ nativeEvent }) => setFinger(nativeEvent.locationX)}
        onResponderRelease={() => setFinger(null)}
        onResponderTerminate={() => setFinger(null)}
      >
        <Svg width="100%" height={HEIGHT} pointerEvents="none">
          <Line
            x1={0}
            x2={width}
            y1={HEIGHT - EDGE}
            y2={HEIGHT - EDGE}
            stroke={theme.border}
            strokeWidth={1}
          />
          {touched && (
            <Line
              x1={touched.x}
              x2={touched.x}
              y1={0}
              y2={HEIGHT}
              stroke={theme.disabled}
              strokeWidth={1}
            />
          )}
          <Path
            d={linePath(placed, maxGapMs)}
            stroke={theme.foreground}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {marked && (
            <Circle
              cx={marked.x}
              cy={marked.y}
              r={4}
              fill={theme.foreground}
              stroke={theme.background}
              strokeWidth={2}
            />
          )}
        </Svg>
      </View>
      <View style={styles.axis}>
        {touched ? (
          <Text variant="small">{describe(touched)}</Text>
        ) : (
          <>
            <Text variant="small" tone="mutedForeground">
              {startLabel}
            </Text>
            <Text variant="small" tone="mutedForeground">
              {endLabel}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { gap: 4 },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
