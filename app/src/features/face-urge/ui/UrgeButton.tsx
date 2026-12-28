import { useRouter } from 'expo-router';
import { useImpulseEntries, waitingEntry } from '@/entities/impulse';
import { Button } from '@/shared/ui';

export function UrgeButton() {
  const router = useRouter();
  const waiting = waitingEntry(useImpulseEntries());
  return waiting ? (
    <Button
      accent="impulse"
      onPress={() =>
        router.push({ pathname: '/urge/[id]', params: { id: waiting.id } })
      }
    >
      Contar como foi
    </Button>
  ) : (
    <Button accent="impulse" onPress={() => router.push('/urge')}>
      Estou com vontade
    </Button>
  );
}
