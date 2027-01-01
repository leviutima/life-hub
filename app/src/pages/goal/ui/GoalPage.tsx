import { useLocalSearchParams, useRouter } from 'expo-router';
import { AREAS } from '@/entities/area';
import { useBooks } from '@/entities/book';
import {
  describeProgress,
  goals,
  progressOf,
  useGoal,
  type Goal,
} from '@/entities/goal';
import {
  agendaOf,
  doneTasks,
  TaskRow,
  tasks as taskRecords,
  useTasks,
} from '@/entities/task';
import { formatDay, useToday } from '@/shared/lib';
import {
  Button,
  Card,
  Chip,
  Choice,
  DraftInput,
  Field,
  Meter,
  pickDay,
  RemoveButton,
  Screen,
  Section,
  SwitchRow,
  Text,
} from '@/shared/ui';
import { MeasureFields } from './MeasureFields';

export function GoalPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goal = useGoal(id);
  return (
    <Screen back title="Meta">
      {goal ? (
        <GoalForm key={goal.id} goal={goal} />
      ) : (
        <Text tone="mutedForeground">Esta meta não existe mais.</Text>
      )}
    </Screen>
  );
}

function GoalForm({ goal }: { goal: Goal }) {
  const router = useRouter();
  const today = useToday();
  const linked = useTasks().filter(({ goalId }) => goalId === goal.id);
  const progress = progressOf(goal, linked, useBooks());
  const update = (changes: Partial<Goal>) => goals.update(goal.id, changes);
  const now = () => new Date().toISOString();
  return (
    <>
      <Card>
        <Field label="Meta">
          <DraftInput
            required
            multiline
            submitBehavior="blurAndSubmit"
            maxLength={200}
            value={goal.title}
            onSave={(title) => update({ title })}
          />
        </Field>
      </Card>
      <Card>
        <Text variant="value">{`${Math.floor(progress.percent)}%`}</Text>
        <Meter label="Progresso" percent={progress.percent} accent="goal" />
        <Text tone="mutedForeground">{describeProgress(progress)}</Text>
        <Button
          variant={
            progress.percent >= 100 && !goal.doneAt ? 'primary' : 'secondary'
          }
          onPress={() => update({ doneAt: goal.doneAt ? null : now() })}
        >
          {goal.doneAt ? 'Reabrir meta' : 'Marcar como alcançada'}
        </Button>
      </Card>
      <Card content="fields">
        <MeasureFields
          title={goal.title}
          measure={goal.measure}
          onChange={(measure) => update({ measure })}
        />
      </Card>
      <Card content="fields">
        <SwitchRow
          label="Meta em foco"
          hint="Aparece primeiro no Início. Só uma por vez."
          value={goal.focusedAt !== null}
          onChange={(focused) => focus(goal, focused ? now() : null)}
        />
        <Choice<null>
          label="Prazo"
          options={[{ value: null, label: 'Sem prazo' }]}
          isSelected={() => goal.deadline === null}
          onSelect={() => update({ deadline: null })}
        >
          <Chip
            selected={goal.deadline !== null}
            onPress={() =>
              pickDay(goal.deadline, (deadline) => update({ deadline }))
            }
          >
            {goal.deadline ? formatDay(goal.deadline, today) : 'Escolher'}
          </Chip>
        </Choice>
        <Choice
          label="Área"
          options={AREAS.map(({ id, name }) => ({ value: id, label: name }))}
          isSelected={(value) => value === goal.area}
          onSelect={(area) =>
            update({ area: area === goal.area ? null : area })
          }
        />
      </Card>
      <Section title="Tarefas ligadas" count={linked.length || undefined}>
        {linked.length === 0 ? (
          <Text tone="mutedForeground" style={{ paddingBottom: 10 }}>
            Abra uma tarefa e escolha esta meta para ligar as duas.
          </Text>
        ) : (
          [
            ...Object.values(agendaOf(linked, today)).flat(),
            ...doneTasks(linked),
          ].map((task) => (
            <TaskRow key={task.id} task={task} today={today} showDay />
          ))
        )}
      </Section>
      <Card>
        <Field label="Anotações">
          <DraftInput
            multiline
            maxLength={2000}
            value={goal.notes}
            onSave={(notes) => update({ notes })}
          />
        </Field>
      </Card>
      <RemoveButton
        title="Apagar esta meta?"
        description="As tarefas ligadas continuam, só perdem a ligação."
        onRemove={() => {
          router.back();
          taskRecords.write(
            linked.map(({ id, ...task }) => ({
              id,
              data: { ...task, goalId: null },
            })),
          );
          goals.remove(goal.id);
        }}
      />
    </>
  );
}

function focus(goal: Goal, focusedAt: string | null): void {
  goals.write([
    ...goals
      .list()
      .filter((other) => other.id !== goal.id && other.focusedAt !== null)
      .map(({ id, ...other }) => ({
        id,
        data: { ...other, focusedAt: null },
      })),
    { id: goal.id, data: { ...goal, focusedAt } },
  ]);
}
