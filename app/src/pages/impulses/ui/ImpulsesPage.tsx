import { useRouter } from 'expo-router';
import {
  describeRule,
  ImpulseRow,
  useImpulses,
  type Impulse,
} from '@/entities/impulse';
import { CloseDayCard } from '@/features/close-day';
import { UrgeCard } from '@/features/face-urge';
import { Card, Screen, Section, Text } from '@/shared/ui';
import { AddImpulse } from './AddImpulse';
import { ChallengeCard } from './ChallengeCard';
import { MedalsSection } from './MedalsSection';
import { RewardsSection } from './RewardsSection';

export function ImpulsesPage() {
  const router = useRouter();
  const impulses = useImpulses();
  const active = impulses.filter(({ archived }) => !archived);
  const paused = impulses.filter(({ archived }) => archived);
  const open = (id: string) =>
    router.push({ pathname: '/impulse/[id]', params: { id } });
  const row = (impulse: Impulse) => (
    <ImpulseRow
      key={impulse.id}
      impulse={impulse}
      detail={describeRule(impulse)}
      hint="Abre o impulso"
      onPress={() => open(impulse.id)}
    />
  );
  return (
    <Screen back title="Impulsos">
      {impulses.length === 0 && (
        <Card>
          <Text variant="heading">O que você quer vencer?</Text>
          <Text tone="mutedForeground">
            Dê o nome que quiser, até uma sigla. Só você vê.
          </Text>
        </Card>
      )}
      <CloseDayCard />
      <UrgeCard />
      {active.length > 0 && <ChallengeCard />}
      {active.length > 0 && (
        <Section title="Ativos" count={active.length}>
          {active.map(row)}
        </Section>
      )}
      {paused.length > 0 && (
        <Section title="Pausados" count={paused.length}>
          {paused.map(row)}
        </Section>
      )}
      <AddImpulse primary={impulses.length === 0} onAdd={open} />
      {impulses.length > 0 && (
        <>
          <RewardsSection />
          <MedalsSection />
        </>
      )}
    </Screen>
  );
}
