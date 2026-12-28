import { useRouter } from 'expo-router';
import {
  useImpulseEntries,
  useImpulses,
  useLevel,
  waitingEntry,
} from '@/entities/impulse';
import { UrgeButton } from '@/features/face-urge';
import { Card, ImpulseIcon, Meter, SectionHeader, Text } from '@/shared/ui';

export function ImpulsesCard() {
  const router = useRouter();
  const { level, points, needed } = useLevel();
  const waiting = waitingEntry(useImpulseEntries());
  const active = useImpulses().some(({ archived }) => !archived);
  const started = active || Boolean(waiting);
  return (
    <Card style={{ paddingTop: 8 }}>
      <SectionHeader
        title="Impulsos"
        badge={{ icon: ImpulseIcon, accent: 'impulse' }}
        count={started ? `Nível ${level}` : undefined}
        action={{
          label: started ? 'Ver todos' : 'Começar',
          onPress: () => router.push('/impulses'),
        }}
      />
      {started ? (
        <>
          <Meter
            label={`Pontos do nível ${level}`}
            percent={(points / needed) * 100}
            accent="impulse"
          />
          <UrgeButton />
        </>
      ) : (
        <Text tone="mutedForeground">
          Escolha algo que você quer vencer e acompanhe aqui.
        </Text>
      )}
    </Card>
  );
}
