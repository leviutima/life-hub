import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { byDeadline, focusedGoal, GoalRow, useGoals } from '@/entities/goal';
import { HabitRow, useHabitChecks, useHabits } from '@/entities/habit';
import { TaskRow, useTasks } from '@/entities/task';
import { UpdateNotice } from '@/features/app-update';
import { CloseDayCard } from '@/features/close-day';
import { QuickAdd } from '@/features/quick-add';
import { RemindersNotice } from '@/features/reminders';
import { SyncNotice } from '@/features/sync-status';
import {
  daysBetween,
  formatDay,
  formatLongDay,
  useToday,
  type Day,
} from '@/shared/lib';
import {
  GoalIcon,
  HabitIcon,
  Screen,
  Section,
  TasksIcon,
  Text,
} from '@/shared/ui';
import { habitsOn, tasksOn, weekAround } from '../model/day-plan';
import { ImpulsesCard } from './ImpulsesCard';
import { WeekStrip } from './WeekStrip';

export function TodayPage() {
  const router = useRouter();
  const today = useToday();
  const tasks = useTasks();
  const habits = useHabits();
  const checks = useHabitChecks();
  const goals = useGoals();
  const [chosen, setChosen] = useState<Day | null>(null);

  const week = weekAround(today, tasks);
  const day = week.some((other) => other.day === chosen) ? chosen! : today;
  const dayTasks = tasksOn(tasks, day, today);
  const dayHabits = habitsOn(habits, day);
  const focused = focusedGoal(goals);
  const openGoals = goals
    .filter(({ doneAt }) => !doneAt)
    .sort(
      (a, b) =>
        Number(b.id === focused?.id) - Number(a.id === focused?.id) ||
        byDeadline(a, b),
    );
  const isToday = day === today;
  const near = Math.abs(daysBetween(today, day)) <= 1;
  const [weekday = '', date] = formatLongDay(day).split(', ');

  return (
    <Screen
      title={near ? formatDay(day, today) : weekday}
      subtitle={near ? formatLongDay(day) : date}
      floating={<QuickAdd initialKind="task" day={day < today ? today : day} />}
    >
      <SyncNotice />
      <RemindersNotice />
      <UpdateNotice />
      <WeekStrip
        week={week}
        today={today}
        selected={day}
        onSelect={(next) => setChosen(next === today ? null : next)}
      />
      <CloseDayCard />
      <Section
        title="Tarefas"
        badge={{ icon: TasksIcon, accent: 'task' }}
        action={{ label: 'Ver todas', onPress: () => router.push('/tasks') }}
      >
        {dayTasks.map((task) => (
          <TaskRow key={task.id} task={task} today={today} />
        ))}
        {dayTasks.length === 0 && (
          <Text tone="mutedForeground" style={styles.empty}>
            {tasks.length === 0
              ? 'Toque no + e escreva do seu jeito, como “pagar internet amanhã 9h”.'
              : isToday
                ? 'Nada marcado para hoje.'
                : 'Nada marcado para este dia.'}
          </Text>
        )}
      </Section>
      {habits.length > 0 && (
        <Section
          title="Hábitos"
          badge={{ icon: HabitIcon, accent: 'habit' }}
          action={{ label: 'Ver todos', onPress: () => router.push('/habits') }}
        >
          {dayHabits.map((habit) => (
            <HabitRow
              key={habit.id}
              habit={habit}
              checks={checks}
              today={today}
              day={day}
              showStreak={false}
            />
          ))}
          {dayHabits.length === 0 && (
            <Text tone="mutedForeground" style={styles.empty}>
              Dia de folga.
            </Text>
          )}
        </Section>
      )}
      {goals.length > 0 && (
        <Section
          title="Metas"
          badge={{ icon: GoalIcon, accent: 'goal' }}
          action={{ label: 'Ver todas', onPress: () => router.push('/goals') }}
        >
          {openGoals.map((goal) => (
            <GoalRow key={goal.id} goal={goal} tasks={tasks} />
          ))}
          {openGoals.length === 0 && (
            <Text tone="mutedForeground" style={styles.empty}>
              Todas alcançadas.
            </Text>
          )}
        </Section>
      )}
      <ImpulsesCard />
    </Screen>
  );
}

const styles = StyleSheet.create({ empty: { paddingBottom: 10 } });
