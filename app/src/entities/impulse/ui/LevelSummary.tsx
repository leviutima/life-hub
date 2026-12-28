import { StyleSheet, View } from 'react-native';
import { Ring, Text } from '@/shared/ui';
import type { Level } from '../model/game';

export function LevelSummary({ level }: { level: Level }) {
  const left = level.needed - level.points;
  return (
    <View style={styles.row}>
      <Ring
        label={`Pontos do nível ${level.level}`}
        done={level.points}
        total={level.needed}
        text={String(level.level)}
      />
      <View style={styles.text}>
        <Text variant="heading">{`Nível ${level.level}`}</Text>
        <Text variant="small" tone="mutedForeground">
          {`Faltam ${left} pontos para o nível ${level.level + 1}.`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  text: { flex: 1, gap: 2 },
});
