import { collection, createId, useCollection } from '@/shared/records';
import { rewardSchema } from '../model/reward';

export const rewards = collection('reward', rewardSchema);

export const useRewards = () => useCollection(rewards);

export function addReward(title: string, level: number): void {
  rewards.put(createId(), {
    title,
    level,
    claimedAt: null,
    createdAt: new Date().toISOString(),
  });
}
