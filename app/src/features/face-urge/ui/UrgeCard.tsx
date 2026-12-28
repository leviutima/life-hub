import {
  LevelSummary,
  useImpulseEntries,
  useImpulses,
  useLevel,
  waitingEntry,
} from '@/entities/impulse';
import { Card } from '@/shared/ui';
import { UrgeButton } from './UrgeButton';

export function UrgeCard() {
  const level = useLevel();
  const waiting = waitingEntry(useImpulseEntries());
  const active = useImpulses().some(({ archived }) => !archived);
  if (!active && !waiting) {
    return null;
  }
  return (
    <Card>
      <LevelSummary level={level} />
      <UrgeButton />
    </Card>
  );
}
