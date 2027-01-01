import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import {
  useDaysOff,
  useHabitChecks,
  useHabits,
  useHabitSkips,
} from '@/entities/habit';
import { useImpulseEntries } from '@/entities/impulse';
import { useTasks } from '@/entities/task';
import { useToday } from '@/shared/lib';
import { useRecordsState } from '@/shared/records';
import { applyReminders, askToNotify, canNotify } from '../api/notifications';
import { planReminders } from './plan-reminders';

let blocked = false;
let asked = false;
const listeners = new Set<() => void>();

function setBlocked(value: boolean): void {
  if (value !== blocked) {
    blocked = value;
    listeners.forEach((listener) => listener());
  }
}

export function useRemindersBlocked(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => blocked,
  );
}

export function useReminders(): void {
  const { owner } = useRecordsState();
  const tasks = useTasks();
  const habits = useHabits();
  const checks = useHabitChecks();
  const skips = useHabitSkips();
  const daysOff = useDaysOff();
  const entries = useImpulseEntries();
  const today = useToday();
  const [opened, setOpened] = useState(0);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setOpened((count) => count + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (owner === null) {
      return;
    }
    const planned = planReminders(
      { tasks, habits, checks, skips, daysOff, entries },
      Date.now(),
    );
    const update = async () => {
      if (planned.length === 0) {
        setBlocked(false);
      } else {
        const allowed = asked ? await canNotify() : await askToNotify();
        asked = true;
        setBlocked(!allowed);
      }
      await applyReminders(planned);
    };
    update().catch(() => setBlocked(true));
  }, [owner, tasks, habits, checks, skips, daysOff, entries, today, opened]);
}
