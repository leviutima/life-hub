import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useLevel } from '@/entities/impulse';
import {
  byLevel,
  describeReward,
  useRewards,
  type Reward,
} from '@/entities/reward';
import { Section, Sheet, Text } from '@/shared/ui';
import { RewardForm } from './RewardForm';

export function RewardsSection() {
  const { level } = useLevel();
  const rewards = [...useRewards()].sort(byLevel);
  const [editing, setEditing] = useState<Reward | 'new' | null>(null);
  const close = () => setEditing(null);
  return (
    <>
      <Section
        title="Prêmios"
        action={{ label: 'Adicionar', onPress: () => setEditing('new') }}
      >
        {rewards.length === 0 ? (
          <Text tone="mutedForeground" style={styles.empty}>
            Escolha algo que você quer e o nível que libera. Só não vale o
            próprio impulso.
          </Text>
        ) : (
          rewards.map((reward) => (
            <Pressable
              key={reward.id}
              accessibilityRole="button"
              accessibilityHint="Abre o prêmio"
              onPress={() => setEditing(reward)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <Text numberOfLines={2} style={styles.title}>
                {reward.title}
              </Text>
              <Text variant="small" tone="mutedForeground">
                {describeReward(reward, level)}
              </Text>
            </Pressable>
          ))
        )}
      </Section>
      <Sheet open={editing !== null} label="Prêmio" onClose={close}>
        {editing !== null && (
          <RewardForm
            reward={editing === 'new' ? null : editing}
            level={level}
            onDone={close}
          />
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  empty: { paddingBottom: 10 },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  pressed: { opacity: 0.6 },
  title: { flex: 1 },
});
