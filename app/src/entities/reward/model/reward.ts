import { z } from 'zod';

export const REWARD_LEVELS = [2, 3, 5, 7, 10, 15, 20];

export const rewardSchema = z.object({
  title: z.string().trim().min(1).max(200),
  level: z.number().min(1).max(100),
  claimedAt: z.string().nullable(),
  createdAt: z.string(),
});

export type RewardData = z.infer<typeof rewardSchema>;
export type Reward = RewardData & { id: string };

export function byLevel(a: Reward, b: Reward): number {
  return a.level - b.level || a.createdAt.localeCompare(b.createdAt);
}

export function describeReward(
  { level, claimedAt }: RewardData,
  current: number,
): string {
  if (claimedAt !== null) {
    return 'Aproveitado';
  }
  return current >= level ? 'Liberado' : `Nível ${level}`;
}
