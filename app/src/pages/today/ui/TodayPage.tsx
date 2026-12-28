import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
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
import { CloseDayCard } from '@/features/close-day';
import { UrgeCard } from '@/features/face-urge';
import { RemindersNotice } from '@/features/reminders';
import { SyncNotice } from '@/features/sync-status';
import { formatLongDay, timeOf, useNow, useToday } from '@/shared/lib';
import { Card, Screen, Section, Text } from '@/shared/ui';
import { summarizeDay } from '../model/summarize-day';
import { DaySummaryCard } from './DaySummaryCard';

const CLOCK_MS = 30_000;

export function TodayPage() {
  const router = useRouter();
  const today = useToday();
  const now = useNow(CLOCK_MS);
  const tasks = useTasks();
  const habits = useHabits();
  const checks = useHabitChecks();
  const goals = useGoals();
  const [showDone, setShowDone] = useState(false);

  const agenda = agendaOf(tasks, today);
  const done = doneOn(tasks, today);
  const dueHabits = habits.filter((habit) => isDue(habit, today));
  const openHabits = dueHabits.filter(
    (habit) => !checkedDays(checks, habit.id).has(today),
  );
  const checkedToday = dueHabits.length - openHabits.length;
  const openTasks = agenda.late.length + agenda.today.length;
  const summary = summarizeDay(
    {
      late: agenda.late,
      tasks: agenda.today,
      tasksDone: done.length,
      habits: openHabits,
      habitsDone: checkedToday,
    },
    timeOf(now),
  );
  const goal = focusedGoal(goals);
  const empty = tasks.length + habits.length + goals.length === 0;

  return (
    <Screen title="Hoje" subtitle={formatLongDay(today)}>
      <SyncNotice />
      <RemindersNotice />
      <UpdateNotice />
      <CloseDayCard />
      <UrgeCard />
      {empty ? (
        <Card>
          <Text variant="heading">Seu dia começa aqui</Text>
          <Text tone="mutedForeground">
            Toque no + e escreva do seu jeito, como “pagar internet amanhã 9h”.
          </Text>
        </Card>
      ) : (
        <>
          {summary && <DaySummaryCard summary={summary} />}
          <Section
            title="Tarefas"
            count={
              openTasks === 0
                ? undefined
                : openTasks === 1
                  ? '1 aberta'
                  : `${openTasks} abertas`
            }
          >
            {[...agenda.late, ...agenda.today].map((task) => (
              <TaskRow key={task.id} task={task} today={today} />
            ))}
            {openTasks === 0 && (
              <Text tone="mutedForeground" style={styles.empty}>
                {done.length > 0
                  ? 'Nenhuma tarefa aberta.'
                  : 'Nada marcado para hoje.'}
              </Text>
            )}
          </Section>
          {habits.length > 0 && (
            <Section
              title="Hábitos"
              count={
                dueHabits.length > 0
                  ? `${checkedToday} de ${dueHabits.length}`
                  : undefined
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
                  showStreak={false}
                />
              ))}
              {dueHabits.length === 0 && (
                <Text tone="mutedForeground" style={styles.empty}>
                  Hoje é dia de folga.
                </Text>
              )}
            </Section>
          )}
          {goal && (
            <GoalCard
              goal={goal}
              tasks={tasks}
              today={today}
              label="Meta em foco"
            />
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

const styles = StyleSheet.create({ empty: { paddingBottom: 10 } });
