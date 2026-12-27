import { dayOf } from '@/shared/lib';
import { collection, createId, useCollection } from '@/shared/records';
import { complete, reopen } from '../model/completion';
import { newTask, taskSchema, type Task, type TaskData } from '../model/task';

export const tasks = collection('task', taskSchema);

export const useTasks = () => useCollection(tasks);

export function useTask(id: string): Task | undefined {
  return useTasks().find((task) => task.id === id);
}

export function addTask(title: string, changes?: Partial<TaskData>): string {
  const id = createId();
  tasks.put(id, newTask(title, new Date().toISOString(), changes));
  return id;
}

export function toggleTask(task: Task): void {
  const now = new Date();
  tasks.write(
    task.doneAt
      ? reopen(
          task,
          task.seriesId === null ? undefined : tasks.find(task.seriesId),
        )
      : complete(task, now.toISOString(), dayOf(now)),
  );
}
