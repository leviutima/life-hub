import { useRouter } from 'expo-router';
import {
  LevelSummary,
  useImpulseEntries,
  useImpulses,
  useLevel,
  waitingEntry,
} from '@/entities/impulse';
import { Button, Card } from '@/shared/ui';

export function UrgeCard() {
  const router = useRouter();
  const level = useLevel();
  const waiting = waitingEntry(useImpulseEntries());
  const active = useImpulses().some(({ archived }) => !archived);
  if (!active && !waiting) {
    return null;
  }
  return (
    <Card>
      <LevelSummary level={level} />
      {waiting ? (
        <Button
          onPress={() =>
            router.push({ pathname: '/urge/[id]', params: { id: waiting.id } })
          }
        >
          Contar como foi
        </Button>
      ) : (
        <Button onPress={() => router.push('/urge')}>Estou com vontade</Button>
      )}
    </Card>
  );
}
