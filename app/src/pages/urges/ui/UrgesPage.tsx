import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  describeRule,
  ImpulseRow,
  isFreeOn,
  logEntry,
  PAUSE_MINUTES,
  startPause,
  useImpulses,
  type Impulse,
} from '@/entities/impulse';
import { useToday } from '@/shared/lib';
import { Button, Screen, Section, Text } from '@/shared/ui';

export function UrgesPage() {
  const router = useRouter();
  const today = useToday();
  const { day } = useLocalSearchParams<{ day?: string }>();
  const [logging, setLogging] = useState(day !== undefined);
  const active = useImpulses().filter(({ archived }) => !archived);
  const choose = (impulse: Impulse) => {
    const id = logging ? logEntry(impulse, day ?? null) : startPause(impulse);
    router.replace({ pathname: '/urge/[id]', params: { id } });
  };
  return (
    <Screen
      back
      title={logging ? 'O que aconteceu?' : 'Vontade de quê?'}
      subtitle={
        logging
          ? 'Escolha para registrar.'
          : `Escolha para começar uma pausa de ${PAUSE_MINUTES} minutos.`
      }
    >
      {active.length === 0 ? (
        <Text tone="mutedForeground">Nenhum impulso ativo.</Text>
      ) : (
        <Section title="Seus impulsos">
          {active.map((impulse) => (
            <ImpulseRow
              key={impulse.id}
              impulse={impulse}
              detail={
                !logging && isFreeOn(impulse, today)
                  ? 'Hoje é dia livre'
                  : describeRule(impulse)
              }
              hint={logging ? 'Registra o que aconteceu' : 'Começa a pausa'}
              onPress={() => choose(impulse)}
            />
          ))}
        </Section>
      )}
      {!logging && active.length > 0 && (
        <Button variant="ghost" onPress={() => setLogging(true)}>
          Já aconteceu, só registrar
        </Button>
      )}
    </Screen>
  );
}
