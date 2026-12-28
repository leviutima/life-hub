import {
  ENTRIES_FOR_PATTERNS,
  EntryRow,
  isWin,
  newestFirst,
  patternsOf,
  relapsesByWeek,
  savingsOf,
  useImpulseEntries,
  type Impulse,
} from '@/entities/impulse';
import { formatMoney, useToday } from '@/shared/lib';
import { Card, Row, Section, Text } from '@/shared/ui';

const WEEKS = ['Esta semana', 'Semana passada', 'Há 2 semanas', 'Há 3 semanas'];
const VISIBLE_ENTRIES = 10;

export function HistorySections({ impulse }: { impulse: Impulse }) {
  const today = useToday();
  const entries = useImpulseEntries()
    .filter(({ impulseId }) => impulseId === impulse.id)
    .sort(newestFirst);
  if (entries.length === 0) {
    return null;
  }
  const answered = entries.filter(({ outcome }) => outcome !== null);
  const patterns = patternsOf(answered);
  const relapses = relapsesByWeek(entries, today, WEEKS.length);
  return (
    <>
      <Card>
        <Row label="Vontades vencidas">
          {String(entries.filter(isWin).length)}
        </Row>
        {impulse.cost !== null && (
          <Row label="Economia estimada">
            {formatMoney(savingsOf(impulse, entries))}
          </Row>
        )}
      </Card>
      <Card>
        <Text variant="heading">Recaídas por semana</Text>
        {WEEKS.map((label, index) => (
          <Row key={label} label={label}>
            {String(relapses[index])}
          </Row>
        ))}
      </Card>
      <Card>
        <Text variant="heading">Quando a vontade aparece</Text>
        {patterns.length === 0 ? (
          <Text tone="mutedForeground">
            {`Com ${ENTRIES_FOR_PATTERNS} registros o app começa a mostrar o padrão. Você tem ${answered.length}.`}
          </Text>
        ) : (
          patterns.map(({ label, value, count, total }) => (
            <Row key={label} label={label}>
              {`${value} (${count} de ${total})`}
            </Row>
          ))
        )}
      </Card>
      <Section title="Últimos registros">
        {entries.slice(0, VISIBLE_ENTRIES).map((entry) => (
          <EntryRow key={entry.id} entry={entry} today={today} />
        ))}
      </Section>
    </>
  );
}
