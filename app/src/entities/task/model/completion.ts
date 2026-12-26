import type { Day } from '@/shared/lib/calendar';
import { advance } from './repeat';
import type { Task, TaskData } from './task';

export interface TaskChange {
  id: string;
  data: TaskData | null;
}

export function complete(task: Task, doneAt: string, today: Day): TaskChange[] {
  const { id, ...data } = task;
  if (!data.repeat) {
    return [{ id, data: { ...data, doneAt } }];
  }
  const day = data.day ?? today;
  return [
    {
      id: `${id}:${day}`,
      data: { ...data, day, repeat: null, seriesId: id, doneAt },
    },
    { id, data: { ...data, day: advance(data.repeat, day, today) } },
  ];
}

export function reopen(task: Task, series: Task | undefined): TaskChange[] {
  const { id, ...data } = task;
  if (!series?.repeat || series.id !== data.seriesId) {
    return [{ id, data: { ...data, doneAt: null } }];
  }
  const { id: seriesId, ...seriesData } = series;
  const day =
    data.day !== null && (series.day === null || data.day < series.day)
      ? data.day
      : series.day;
  return [
    { id, data: null },
    { id: seriesId, data: { ...seriesData, day } },
  ];
}
