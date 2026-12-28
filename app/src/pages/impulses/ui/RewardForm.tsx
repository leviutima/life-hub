import { useState } from 'react';
import {
  addReward,
  REWARD_LEVELS,
  rewards,
  type Reward,
} from '@/entities/reward';
import { Button, Choice, Field, Input } from '@/shared/ui';

interface Props {
  reward: Reward | null;
  level: number;
  onDone: () => void;
}

export function RewardForm({ reward, level, onDone }: Props) {
  const [title, setTitle] = useState(reward?.title ?? '');
  const [target, setTarget] = useState(
    reward?.level ??
      REWARD_LEVELS.find((option) => option > level) ??
      REWARD_LEVELS.at(-1)!,
  );
  const save = () => {
    if (reward) {
      rewards.update(reward.id, { title, level: target });
    } else {
      addReward(title, target);
    }
    onDone();
  };
  const claimed = reward !== null && reward.claimedAt !== null;
  return (
    <>
      <Field label="Prêmio">
        <Input
          value={title}
          onChangeText={setTitle}
          maxLength={200}
          returnKeyType="done"
        />
      </Field>
      <Choice
        label={`Libera no nível (você está no ${level})`}
        options={REWARD_LEVELS.map((value) => ({
          value,
          label: String(value),
        }))}
        isSelected={(value) => value === target}
        onSelect={setTarget}
      />
      <Button disabled={title.trim() === ''} onPress={save}>
        Salvar
      </Button>
      {reward && (claimed || level >= reward.level) && (
        <Button
          variant="secondary"
          onPress={() => {
            rewards.update(reward.id, {
              claimedAt: claimed ? null : new Date().toISOString(),
            });
            onDone();
          }}
        >
          {claimed ? 'Ainda não aproveitei' : 'Já aproveitei'}
        </Button>
      )}
      {reward && (
        <Button
          variant="ghost"
          onPress={() => {
            rewards.remove(reward.id);
            onDone();
          }}
        >
          Apagar
        </Button>
      )}
    </>
  );
}
