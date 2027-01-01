import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  checkedDays,
  habits,
  lastDays,
  removeHabit,
  streakOf,
  toggleHabit,
  useDaysOff,
  useHabit,
  useHabitChecks,
  type Habit,
} from '@/entities/habit';
import { formatDay, useToday } from '@/shared/lib';
import {
  Card,
  Chip,
  Choice,
  DraftInput,
  Field,
  pickTime,
  RemoveButton,
  Row,
  Screen,
  SwitchRow,
  Text,
  WeekdayChoice,
} from '@/shared/ui';

const HISTORY_DAYS = 30;
const EDITABLE_DAYS = 7;

export function HabitPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const habit = useHabit(id);
  return (
    <Screen back title="Hábito">
      {habit ? (
        <HabitForm key={habit.id} habit={habit} />
      ) : (
        <Text tone="mutedForeground">Este hábito não existe mais.</Text>
      )}
    </Screen>
  );
}

function HabitForm({ habit }: { habit: Habit }) {
  const router = useRouter();
  const today = useToday();
  const checked = checkedDays(useHabitChecks(), habit.id);
  const daysOff = new Set(useDaysOff().map(({ day }) => day));
  const history = lastDays(habit, checked, daysOff, today, HISTORY_DAYS);
  const done = history.filter(({ state }) => state === 'done').length;
  const update = (changes: Partial<Habit>) => habits.update(habit.id, changes);
  return (
    <>
      <Card>
        <Field label="Hábito">
          <DraftInput
            required
            multiline
            submitBehavior="blurAndSubmit"
            maxLength={200}
            value={habit.title}
            onSave={(title) => update({ title })}
          />
        </Field>
      </Card>
      <Card>
        <Row label="Sequência atual">
          {String(streakOf(habit, checked, daysOff, today))}
        </Row>
        <Row label={`Feito nos últimos ${HISTORY_DAYS} dias`}>
          {String(done)}
        </Row>
      </Card>
      <Card>
        <Choice
          label="Marcar os últimos dias"
          options={history
            .slice(-EDITABLE_DAYS)
            .reverse()
            .map(({ day }) => ({ value: day, label: formatDay(day, today) }))}
          isSelected={(day) => checked.has(day)}
          onSelect={(day) => toggleHabit(habit.id, day)}
        />
      </Card>
      <Card content="fields">
        <WeekdayChoice
          label="Dias do hábito"
          selected={habit.weekdays}
          onChange={(weekdays) => update({ weekdays })}
        />
        <Choice<null>
          label="Lembrete"
          options={[{ value: null, label: 'Sem lembrete' }]}
          isSelected={() => habit.time === null}
          onSelect={() => update({ time: null })}
        >
          <Chip
            selected={habit.time !== null}
            onPress={() => pickTime(habit.time, (time) => update({ time }))}
          >
            {habit.time ?? 'Escolher hora'}
          </Chip>
        </Choice>
        <SwitchRow
          label="Pausado"
          hint="Sai do Início e para de lembrar. O histórico fica."
          value={habit.archived}
          onChange={(archived) => update({ archived })}
        />
      </Card>
      <RemoveButton
        title="Apagar este hábito?"
        description="O histórico dele também é apagado. Para só dar um tempo, use Pausado."
        onRemove={() => {
          router.back();
          removeHabit(habit.id);
        }}
      />
    </>
  );
}
