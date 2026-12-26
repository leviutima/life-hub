import { collection, createId, useCollection } from '@/shared/records';
import { goalSchema, type Goal, type GoalData } from '../model/goal';

export const goals = collection('goal', goalSchema);

export const useGoals = () => useCollection(goals);

export function useGoal(id: string): Goal | undefined {
  return useGoals().find((goal) => goal.id === id);
}

export function addGoal(title: string, changes?: Partial<GoalData>): string {
  const id = createId();
  goals.put(id, {
    title,
    notes: '',
    area: null,
    deadline: null,
    measure: { kind: 'tasks' },
    focusedAt: null,
    doneAt: null,
    createdAt: new Date().toISOString(),
    ...changes,
  });
  return id;
}
