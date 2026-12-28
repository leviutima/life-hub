import { useRouter } from 'expo-router';
import { useState } from 'react';
import { areaName } from '@/entities/area';
import { addGoal } from '@/entities/goal';
import { addHabit, EVERY_DAY } from '@/entities/habit';
import { addTask, describeRepeat, describeWeekdays } from '@/entities/task';
import { dayOf, formatDay, useNow, type Day } from '@/shared/lib';
import { parseEntry, type Entry, type EntryPart } from './parse-entry';

export type EntryKind = 'task' | 'habit' | 'goal';

export interface EntryNote {
  part: EntryPart;
  text: string;
  removable: boolean;
}

const CLOCK_MS = 30_000;
const NONE: ReadonlySet<EntryPart> = new Set();

export function useQuickAdd(
  initialKind: EntryKind,
  defaultDay: Day | null,
  onDone: () => void,
) {
  const router = useRouter();
  const [kind, setKind] = useState(initialKind);
  const [text, setText] = useState('');
  const [ignored, setIgnored] = useState(NONE);

  const now = useNow(CLOCK_MS);
  const today = dayOf(now);
  const parsed = parseEntry(text, now, ignored);
  const entry: Entry =
    kind === 'task' && defaultDay && !parsed.day && !ignored.has('when')
      ? { ...parsed, day: defaultDay }
      : parsed;

  const submit = () => {
    const { title, area, day, time, repeat } = entry;
    if (title === '') {
      return;
    }
    onDone();
    if (kind === 'task') {
      addTask(title, {
        area,
        day,
        time,
        repeat,
        reminder: time === null ? null : 0,
      });
    } else if (kind === 'habit') {
      addHabit(title, { time, weekdays: weekdaysOf(entry) });
    } else {
      const id = addGoal(title, { area, deadline: day });
      router.push({ pathname: '/goal/[id]', params: { id } });
    }
  };

  return {
    kind,
    setKind,
    text,
    setText: (next: string) => {
      setText(next);
      if (next.trim() === '') {
        setIgnored(NONE);
      }
    },
    notes: notesOf(kind, entry, today),
    ignore: (part: EntryPart) => setIgnored(new Set([...ignored, part])),
    ready: entry.title !== '',
    submit,
  };
}

function weekdaysOf({ repeat }: Entry): number[] {
  return repeat?.unit === 'week' ? repeat.weekdays : EVERY_DAY;
}

function notesOf(kind: EntryKind, entry: Entry, today: string): EntryNote[] {
  const { area, day, time, repeat } = entry;
  const notes: EntryNote[] = [];
  if (kind === 'habit') {
    const weekdays = weekdaysOf(entry);
    notes.push({
      part: 'when',
      text: [
        weekdays.length === 7 ? 'Todo dia' : describeWeekdays(weekdays),
        time,
      ]
        .filter(Boolean)
        .join(', '),
      removable: repeat !== null || time !== null || day !== null,
    });
    return notes;
  }
  if (day !== null) {
    const when = [
      formatDay(day, today),
      kind === 'task' && time,
      kind === 'task' && repeat && describeRepeat(repeat),
    ]
      .filter(Boolean)
      .join(', ');
    notes.push({
      part: 'when',
      text: kind === 'goal' ? `Até ${when.toLowerCase()}` : when,
      removable: true,
    });
  }
  const name = areaName(area);
  if (name) {
    notes.push({ part: 'area', text: name, removable: true });
  }
  return notes;
}
