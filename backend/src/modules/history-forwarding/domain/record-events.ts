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
  [RecordKind.BOOK]: {
    name: 'book',
    fields: ['title', 'author', 'status'],
  },
} as const;

type Subject = keyof typeof SUBJECTS;

const MARKS = {
  [RecordKind.HABIT_CHECK]: {
    set: 'habit.checked',
    cleared: 'habit.unchecked',
    fields: ['habitId', 'day'],
  },
  [RecordKind.HABIT_SKIP]: {
    set: 'habit.skipped',
    cleared: 'habit.unskipped',
    fields: ['habitId', 'day', 'reason'],
  },
  [RecordKind.DAY_OFF]: {
    set: 'day_off.marked',
    cleared: 'day_off.unmarked',
    fields: ['day'],
  },
  [RecordKind.BOOK_PROGRESS]: {
    set: 'book.progressed',
    cleared: 'book.progress_cleared',
    fields: ['bookId', 'percent'],
  },
} as const;

type Mark = keyof typeof MARKS;

const isMark = (kind: string): kind is Mark => kind in MARKS;

export const FORWARDED_KINDS: readonly string[] = [
  ...Object.keys(SUBJECTS),
  ...Object.keys(MARKS),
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

  if (isMark(kind)) {
    const { set, cleared, fields } = MARKS[kind];
    return data
      ? [
          event(
            set,
            editedAt,
            Object.fromEntries(fields.map((field) => [field, data[field]])),
          ),
        ]
      : [event(cleared, editedAt)];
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
