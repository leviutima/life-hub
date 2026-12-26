import { StyleSheet, View } from 'react-native';
import { formatPercent, type LinePoint } from '@/shared/lib';
import { Card, LineChart, Text } from '@/shared/ui';

const HOUR_MS = 60 * 60 * 1000;
const MISSING_AFTER_MS = 3 * 60 * 1000;

interface Props {
  title: string;
  detail?: string;
  percent: number;
  points: LinePoint[];
  now: number;
}

export function UsageCard({ title, detail, percent, points, now }: Props) {
  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.title}>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          {detail && <Text tone="mutedForeground">{detail}</Text>}
        </View>
        <Text variant="value">{formatPercent(percent)}</Text>
      </View>
      {points.length > 1 && (
        <LineChart
          label={`${title} na última hora`}
          points={points}
          from={now - HOUR_MS}
          to={now}
          maxGapMs={MISSING_AFTER_MS}
          startLabel="1 h atrás"
          endLabel="agora"
          describe={({ at, value }) =>
            `${clockOf(at)} · ${formatPercent(value)}`
          }
        />
      )}
    </Card>
  );
}

function clockOf(at: number): string {
  const moment = new Date(at);
  return [moment.getHours(), moment.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1 },
});
