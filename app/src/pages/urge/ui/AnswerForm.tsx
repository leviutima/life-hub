import { useRouter } from 'expo-router';
import {
  FEELINGS,
  impulseEntries,
  isRelapse,
  LevelSummary,
  moveEntry,
  PLACES,
  pointsOf,
  useImpulseDays,
  useImpulseEntries,
  useLevel,
  type Impulse,
  type ImpulseEntry,
  type Outcome,
} from '@/entities/impulse';
import { dayOf, formatDay, momentOf, timeOf, useToday } from '@/shared/lib';
import {
  Button,
  Card,
  Chip,
  Choice,
  pickDay,
  pickTime,
  RemoveButton,
  Text,
} from '@/shared/ui';

const OUTCOMES: { value: Outcome; label: string }[] = [
  { value: 'resisted', label: 'Passou' },
  { value: 'gave_in', label: 'Cedi' },
];

interface Props {
  entry: ImpulseEntry;
  impulse: Impulse;
}

export function AnswerForm({ entry, impulse }: Props) {
  const router = useRouter();
  const today = useToday();
  const day = dayOf(entry.at);
  const time = timeOf(entry.at);
  const leave = () =>
    router.canGoBack() ? router.back() : router.replace('/');
  const update = (changes: Partial<ImpulseEntry>) =>
    impulseEntries.update(entry.id, changes);
  return (
    <>
      {entry.outcome !== null && <Result entry={entry} />}
      <Card content="fields">
        <Choice
          label="Resultado"
          options={OUTCOMES}
          isSelected={(value) => value === entry.outcome}
          onSelect={(outcome) => update({ outcome })}
        />
        <Choice label="Quando" options={[]} isSelected={never} onSelect={never}>
          <Chip
            onPress={() =>
              pickDay(day, (next) =>
                moveEntry(entry, impulse, momentOf(next, time)),
              )
            }
          >
            {formatDay(day, today)}
          </Chip>
          <Chip
            onPress={() =>
              pickTime(time, (next) =>
                moveEntry(entry, impulse, momentOf(day, next)),
              )
            }
          >
            {time}
          </Chip>
        </Choice>
        <Choice
          label="Onde (opcional)"
          options={PLACES}
          isSelected={(value) => value === entry.place}
          onSelect={(place) =>
            update({ place: place === entry.place ? null : place })
          }
        />
        <Choice
          label="O que estava sentindo (opcional)"
          options={FEELINGS}
          isSelected={(value) => value === entry.feeling}
          onSelect={(feeling) =>
            update({ feeling: feeling === entry.feeling ? null : feeling })
          }
        />
      </Card>
      <Button disabled={entry.outcome === null} onPress={leave}>
        Pronto
      </Button>
      <RemoveButton
        title="Apagar este registro?"
        description="Os pontos dele também saem."
        onRemove={() => {
          leave();
          impulseEntries.remove(entry.id);
        }}
      />
    </>
  );
}

function Result({ entry }: { entry: ImpulseEntry }) {
  const level = useLevel();
  const entries = useImpulseEntries();
  const days = useImpulseDays();
  const others = entries.filter(({ id }) => id !== entry.id);
  const gained = pointsOf(entries, days) - pointsOf(others, days);
  return (
    <Card>
      <Text variant="heading">
        {[titleOf(entry), gained > 0 && `+${gained} pontos`]
          .filter(Boolean)
          .join(' ')}
      </Text>
      <Text tone="mutedForeground">{detailOf(entry)}</Text>
      <LevelSummary level={level} />
    </Card>
  );
}

function titleOf(entry: ImpulseEntry): string {
  if (entry.outcome === 'resisted') {
    return 'Você venceu essa.';
  }
  return isRelapse(entry) ? 'Registrado.' : 'Dia livre, tudo certo.';
}

function detailOf(entry: ImpulseEntry): string {
  if (entry.outcome === 'resisted') {
    return 'Essa já é sua, mesmo que venha outra depois.';
  }
  return isRelapse(entry)
    ? 'Uma recaída não apaga o que você já fez. A próxima vontade é outra chance.'
    : 'Não conta como recaída.';
}

const never = () => false;
