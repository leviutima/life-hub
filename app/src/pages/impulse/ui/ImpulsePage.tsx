import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  impulses,
  removeImpulse,
  useImpulse,
  type Impulse,
} from '@/entities/impulse';
import {
  Card,
  DraftInput,
  Field,
  NumberInput,
  RemoveButton,
  Screen,
  SwitchRow,
  Text,
  WeekdayChoice,
} from '@/shared/ui';
import { AlternativesField } from './AlternativesField';
import { HistorySections } from './HistorySections';

export function ImpulsePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const impulse = useImpulse(id);
  return (
    <Screen back title="Impulso">
      {impulse ? (
        <ImpulseForm key={impulse.id} impulse={impulse} />
      ) : (
        <Text tone="mutedForeground">Este impulso não existe mais.</Text>
      )}
    </Screen>
  );
}

function ImpulseForm({ impulse }: { impulse: Impulse }) {
  const router = useRouter();
  const update = (changes: Partial<Impulse>) =>
    impulses.update(impulse.id, changes);
  return (
    <>
      <Card>
        <Field label="Nome">
          <DraftInput
            required
            maxLength={200}
            value={impulse.title}
            onSave={(title) => update({ title })}
          />
        </Field>
      </Card>
      <HistorySections impulse={impulse} />
      <Card content="fields">
        <WeekdayChoice
          allowNone
          label="Dias livres"
          selected={impulse.freeDays}
          onChange={(freeDays) => update({ freeDays })}
        />
        <Text variant="small" tone="mutedForeground">
          Nesses dias ceder não conta como recaída. Sem nenhum marcado, a regra
          é zero.
        </Text>
      </Card>
      <Card content="fields">
        <Field
          label="Por que quero vencer"
          hint="Aparece na hora da vontade, com as suas palavras."
        >
          <DraftInput
            multiline
            maxLength={2000}
            value={impulse.reason}
            onSave={(reason) => update({ reason })}
          />
        </Field>
        <AlternativesField
          alternatives={impulse.alternatives}
          onChange={(alternatives) => update({ alternatives })}
        />
      </Card>
      <Card content="fields">
        <SwitchRow
          label="Contar o dinheiro"
          hint="Estima quanto você economiza a cada vontade vencida."
          value={impulse.cost !== null}
          onChange={(counting) => update({ cost: counting ? 0 : null })}
        />
        {impulse.cost !== null && (
          <Field label="Quanto custa cada vez (R$)">
            <NumberInput
              value={impulse.cost}
              onChange={(cost) =>
                update({ cost: Math.min(MAX_COST, Math.max(0, cost)) })
              }
            />
          </Field>
        )}
        <SwitchRow
          label="Pausado"
          hint="Sai da tela Hoje. O histórico e os pontos ficam."
          value={impulse.archived}
          onChange={(archived) => update({ archived })}
        />
      </Card>
      <RemoveButton
        title="Apagar este impulso?"
        description="O histórico e os pontos dele também são apagados. Para só dar um tempo, use Pausado."
        onRemove={() => {
          router.back();
          removeImpulse(impulse.id);
        }}
      />
    </>
  );
}

const MAX_COST = 1e6;
