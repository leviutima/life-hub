import { useState } from 'react';
import { AREAS } from '@/entities/area';
import {
  agendaOf,
  doneTasks,
  TaskRow,
  useTasks,
  type Agenda,
} from '@/entities/task';
import { QuickAdd } from '@/features/quick-add';
import { SyncNotice } from '@/features/sync-status';
import { useToday } from '@/shared/lib';
import { Choice, Screen, Section, Text } from '@/shared/ui';

const VISIBLE_DONE = 50;

const sections: { key: keyof Agenda; title: string; showDay: boolean }[] = [
  { key: 'late', title: 'Atrasadas', showDay: true },
  { key: 'today', title: 'Hoje', showDay: false },
  { key: 'tomorrow', title: 'Amanhã', showDay: false },
  { key: 'week', title: 'Próximos 7 dias', showDay: true },
  { key: 'later', title: 'Depois', showDay: true },
  { key: 'someday', title: 'Sem data', showDay: false },
];

export function TasksPage() {
  const today = useToday();
  const tasks = useTasks();
  const [area, setArea] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  const used = AREAS.filter(({ id }) => tasks.some((task) => task.area === id));
  const chosen = used.some(({ id }) => id === area) ? area : null;
  const visible = tasks.filter((task) => !chosen || task.area === chosen);
  const agenda = agendaOf(visible, today);
  const done = doneTasks(visible);
  const open = visible.length - done.length;

  return (
    <Screen
      back
      title="Tarefas"
      subtitle={open === 1 ? '1 aberta' : `${open} abertas`}
      floating={<QuickAdd initialKind="task" />}
    >
      <SyncNotice />
      {used.length > 0 && (
        <Choice
          options={[
            { value: null, label: 'Todas' },
            ...used.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          isSelected={(value) => value === chosen}
          onSelect={setArea}
        />
      )}
      {open === 0 && (
        <Text tone="mutedForeground">
          Nenhuma tarefa aberta. Toque no + para criar uma.
        </Text>
      )}
      {sections.map(({ key, title, showDay }) =>
        agenda[key].length === 0 ? null : (
          <Section key={key} title={title} count={agenda[key].length}>
            {agenda[key].map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                today={today}
                showDay={showDay}
              />
            ))}
          </Section>
        ),
      )}
      {done.length > 0 && (
        <Section
          title="Concluídas"
          count={done.length}
          action={{
            label: showDone ? 'Esconder' : 'Mostrar',
            onPress: () => setShowDone(!showDone),
          }}
        >
          {showDone &&
            done
              .slice(0, VISIBLE_DONE)
              .map((task) => (
                <TaskRow key={task.id} task={task} today={today} showDay />
              ))}
        </Section>
      )}
    </Screen>
  );
}
