import { StyleSheet, View } from 'react-native';
import { Card, Ring, Text } from '@/shared/ui';
import type { DaySummary } from '../model/summarize-day';

export function DaySummaryCard({ summary }: { summary: DaySummary }) {
  const { done, total, title, detail } = summary;
  return (
    <Card style={styles.card}>
      <Ring label="Feito hoje" done={done} total={total} />
      <View style={styles.text}>
        <Text variant="heading">{title}</Text>
        <Text variant="small" tone="mutedForeground">
          {detail}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  text: { flex: 1, gap: 2 },
});
