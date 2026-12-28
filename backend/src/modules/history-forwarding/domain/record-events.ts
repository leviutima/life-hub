import {
  RecordKind,
  type StoredRecord,
} from '../../records/domain/entities/record.entity.js';
import type { HistoryEvent } from './history.js';
import type { HistoryEventType } from './registration.js';

const SUBJECTS = {
  [RecordKind.TASK]: {
    name: 'task',
    fields: ['title', 'area', 'day', 'time', 'goalId', 'seriesId'],
  },
  [RecordKind.HABIT]: {
    name: 'habit',
    fields: ['title', 'weekdays', 'time', 'archived'],
  },
  [RecordKind.GOAL]: {
    name: 'goal',
    fields: ['title', 'area', 'deadline', 'measure'],
  },
} as const;

type Subject = keyof typeof SUBJECTS;

export const FORWARDED_KINDS: readonly string[] = [
  ...Object.keys(SUBJECTS),
  RecordKind.HABIT_CHECK,
];

export function toEvents(
  { kind, id, editedAt, data }: StoredRecord,
  now: Date,
): HistoryEvent[] {
  if (!FORWARDED_KINDS.includes(kind)) {
    return [];
  }
  const event = (
    type: HistoryEventType,
    moment: unknown,
    details: Record<string, unknown> = {},
  ): HistoryEvent => {
    const at = new Date(typeof moment === 'string' ? moment : editedAt);
    return {
      id: `${type}:${id}:${at.getTime()}`,
      type,
      at: at > now ? now : at,
      data: { id, ...details },
    };
  };

  if (kind === RecordKind.HABIT_CHECK) {
    return data
      ? [
          event('habit.checked', editedAt, {
            habitId: data.habitId,
            day: data.day,
          }),
        ]
      : [event('habit.unchecked', editedAt)];
  }

  const { name, fields } = SUBJECTS[kind as Subject];
  if (!data) {
    return [event(`${name}.deleted`, editedAt)];
  }
  const details = Object.fromEntries(
    fields.map((field) => [field, data[field] ?? null]),
  );
  return [
    event(`${name}.created`, data.createdAt, details),
    ...(name !== 'habit' && data.doneAt
      ? [event(`${name}.completed`, data.doneAt, details)]
      : []),
    ...(editedAt.toISOString() === data.createdAt
      ? []
      : [event(`${name}.changed`, editedAt, details)]),
  ];
}
