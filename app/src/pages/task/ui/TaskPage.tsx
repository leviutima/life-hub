import { useLocalSearchParams, useRouter } from 'expo-router';
import { AREAS } from '@/entities/area';
import { useGoals } from '@/entities/goal';
import { tasks, toggleTask, useTask, type Task } from '@/entities/task';
import { useToday } from '@/shared/lib';
import {
  Button,
  Card,
  Choice,
  DraftInput,
  Field,
  RemoveButton,
  Screen,
  Text,
} from '@/shared/ui';
import { ScheduleFields } from './ScheduleFields';

export function TaskPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const task = useTask(id);
  return (
    <Screen back title="Tarefa">
      {task ? (
        <TaskForm key={task.id} task={task} />
      ) : (
        <Text tone="mutedForeground">Esta tarefa não existe mais.</Text>
      )}
    </Screen>
  );
}

function TaskForm({ task }: { task: Task }) {
  const router = useRouter();
  const today = useToday();
  const goals = useGoals().filter(
    ({ id, doneAt }) => !doneAt || id === task.goalId,
  );
  const update = (changes: Partial<Task>) => tasks.update(task.id, changes);
  return (
    <>
      <Card>
        <Field label="O que fazer">
          <DraftInput
            required
            multiline
            submitBehavior="blurAndSubmit"
            maxLength={200}
            value={task.title}
            onSave={(title) => update({ title })}
          />
        </Field>
        <Button
          variant={task.doneAt ? 'secondary' : 'primary'}
          onPress={() => {
            router.back();
            toggleTask(task);
          }}
        >
          {task.doneAt ? 'Reabrir' : 'Concluir'}
        </Button>
      </Card>
      <Card content="fields">
        <ScheduleFields task={task} today={today} onChange={update} />
      </Card>
      <Card content="fields">
        <Choice
          label="Área"
          options={AREAS.map(({ id, name }) => ({ value: id, label: name }))}
          isSelected={(value) => value === task.area}
          onSelect={(area) =>
            update({ area: area === task.area ? null : area })
          }
        />
        {goals.length > 0 && (
          <Choice
            label="Meta"
            options={goals.map(({ id, title }) => ({
              value: id,
              label: title,
            }))}
            isSelected={(value) => value === task.goalId}
            onSelect={(goalId) =>
              update({ goalId: goalId === task.goalId ? null : goalId })
            }
          />
        )}
      </Card>
      <Card>
        <Field label="Anotações">
          <DraftInput
            multiline
            maxLength={2000}
            value={task.notes}
            onSave={(notes) => update({ notes })}
          />
        </Field>
      </Card>
      <RemoveButton
        title="Apagar esta tarefa?"
        description={
          task.repeat
            ? 'Ela para de se repetir. O que já foi feito continua no histórico.'
            : 'Não dá para desfazer.'
        }
        onRemove={() => {
          router.back();
          tasks.remove(task.id);
        }}
      />
    </>
  );
}
