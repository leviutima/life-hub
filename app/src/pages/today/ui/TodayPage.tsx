import { useRouter } from 'expo-router';
import { useState } from 'react';
import { focusedGoal, GoalCard, useGoals } from '@/entities/goal';
import {
  checkedDays,
  HabitRow,
  isDue,
  useHabitChecks,
  useHabits,
} from '@/entities/habit';
import { agendaOf, doneOn, TaskRow, useTasks } from '@/entities/task';
import { UpdateNotice } from '@/features/app-update';
import { RemindersNotice } from '@/features/reminders';
import { SyncNotice } from '@/features/sync-status';
import { formatLongDay, useToday } from '@/shared/lib';
import { Card, Screen, Section, Text } from '@/shared/ui';

export function TodayPage() {
  const router = useRouter();
  const today = useToday();
  const tasks = useTasks();
  const habits = useHabits();
  const checks = useHabitChecks();
  const goals = useGoals();
  const [showDone, setShowDone] = useState(false);

  const agenda = agendaOf(tasks, today);
  const done = doneOn(tasks, today);
  const dueHabits = habits.filter((habit) => isDue(habit, today));
  const checkedToday = dueHabits.filter((habit) =>
    checkedDays(checks, habit.id).has(today),
  ).length;
  const goal = focusedGoal(goals);
  const empty = tasks.length + habits.length + goals.length === 0;

  return (
    <Screen title="Hoje" subtitle={formatLongDay(today)}>
      <SyncNotice />
      <RemindersNotice />
      <UpdateNotice />
      {empty ? (
        <Card>
          <Text variant="heading">Seu dia começa aqui</Text>
          <Text tone="mutedForeground">
            Toque no + e escreva do seu jeito, como “pagar internet amanhã 9h”.
          </Text>
        </Card>
      ) : (
        <>
          {agenda.late.length > 0 && (
            <Section title="Atrasadas" count={agenda.late.length}>
              {agenda.late.map((task) => (
                <TaskRow key={task.id} task={task} today={today} showDay />
              ))}
            </Section>
          )}
          <Section title="Tarefas" count={agenda.today.length || undefined}>
            {agenda.today.map((task) => (
              <TaskRow key={task.id} task={task} today={today} />
            ))}
            {agenda.today.length === 0 && (
              <Text tone="mutedForeground">
                {done.length > 0
                  ? 'Tudo feito por hoje.'
                  : 'Nada marcado para hoje.'}
              </Text>
            )}
          </Section>
          {habits.length > 0 && (
            <Section
              title={
                dueHabits.length > 0
                  ? `Hábitos  ${checkedToday} de ${dueHabits.length}`
                  : 'Hábitos'
              }
              action={{
                label: 'Ver todos',
                onPress: () => router.push('/habits'),
              }}
            >
              {dueHabits.map((habit) => (
                <HabitRow
                  key={habit.id}
                  habit={habit}
                  checks={checks}
                  today={today}
                />
              ))}
              {dueHabits.length === 0 && (
                <Text tone="mutedForeground">Hoje é dia de folga.</Text>
              )}
            </Section>
          )}
          {goal && (
            <Section title="Meta em foco">
              <GoalCard goal={goal} tasks={tasks} today={today} />
            </Section>
          )}
          {done.length > 0 && (
            <Section
              title="Feito hoje"
              count={done.length}
              action={{
                label: showDone ? 'Esconder' : 'Mostrar',
                onPress: () => setShowDone(!showDone),
              }}
            >
              {showDone &&
                done.map((task) => (
                  <TaskRow key={task.id} task={task} today={today} />
                ))}
            </Section>
          )}
        </>
      )}
    </Screen>
  );
}
