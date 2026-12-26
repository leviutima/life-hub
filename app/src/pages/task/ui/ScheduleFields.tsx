import {
  describeRepeat,
  repeatEvery,
  withDay,
  withRepeat,
  withTime,
  WORKDAYS,
  type Repeat,
  type RepeatUnit,
  type Task,
} from '@/entities/task';
import { addDays, formatDay, type Day } from '@/shared/lib';
import { Chip, Choice, pickDay, pickTime, WeekdayChoice } from '@/shared/ui';

type RepeatOption = RepeatUnit | 'workdays' | 'never';

const repeats: { value: RepeatOption; label: string }[] = [
  { value: 'never', label: 'Não repete' },
  { value: 'day', label: 'Todo dia' },
  { value: 'workdays', label: 'Dias úteis' },
  { value: 'week', label: 'Toda semana' },
  { value: 'month', label: 'Todo mês' },
  { value: 'year', label: 'Todo ano' },
];

const reminders = [
  { value: null, label: 'Sem lembrete' },
  { value: 0, label: 'Na hora' },
  { value: 10, label: '10 min antes' },
  { value: 60, label: '1 h antes' },
  { value: 1440, label: '1 dia antes' },
];

interface Props {
  task: Task;
  today: Day;
  onChange: (changes: Partial<Task>) => void;
}

export function ScheduleFields({ task, today, onChange }: Props) {
  const { day, time, reminder, repeat, seriesId } = task;
  const tomorrow = addDays(today, 1);
  const other = day !== null && day !== today && day !== tomorrow;
  const setDay = (next: Day | null) => onChange(withDay(task, next));
  const setTime = (next: string | null) =>
    onChange(withTime(task, next, today));
  const setRepeat = (next: Repeat | null) =>
    onChange(withRepeat(task, next, today));
  const from = day ?? today;

  return (
    <>
      <Choice<Day | null>
        label="Dia"
        options={[
          { value: today, label: 'Hoje' },
          { value: tomorrow, label: 'Amanhã' },
          { value: null, label: 'Sem data' },
        ]}
        isSelected={(value) => value === day}
        onSelect={setDay}
      >
        <Chip selected={other} onPress={() => pickDay(day, setDay)}>
          {other ? formatDay(day, today) : 'Escolher'}
        </Chip>
      </Choice>
      <Choice<null>
        label="Hora"
        options={[{ value: null, label: 'Sem hora' }]}
        isSelected={() => time === null}
        onSelect={() => setTime(null)}
      >
        <Chip selected={time !== null} onPress={() => pickTime(time, setTime)}>
          {time ?? 'Escolher'}
        </Chip>
      </Choice>
      {time !== null && (
        <Choice
          label="Lembrete"
          options={reminders}
          isSelected={(value) => value === reminder}
          onSelect={(value) => onChange({ reminder: value })}
        />
      )}
      {seriesId === null && (
        <Choice
          label={
            repeat && repeat.interval > 1
              ? `Repetir: ${describeRepeat(repeat)}`
              : 'Repetir'
          }
          options={repeats}
          isSelected={(value) => value === optionOf(repeat)}
          onSelect={(value) => setRepeat(repeatOf(value, from))}
        />
      )}
      {repeat?.unit === 'week' && (
        <WeekdayChoice
          selected={repeat.weekdays}
          onChange={(weekdays) => setRepeat({ ...repeat, weekdays })}
        />
      )}
    </>
  );
}

function optionOf(repeat: Repeat | null): RepeatOption {
  if (!repeat) {
    return 'never';
  }
  return repeat.unit === 'week' &&
    repeat.weekdays.length === WORKDAYS.length &&
    WORKDAYS.every((weekday) => repeat.weekdays.includes(weekday))
    ? 'workdays'
    : repeat.unit;
}

function repeatOf(option: RepeatOption, day: Day): Repeat | null {
  switch (option) {
    case 'never':
      return null;
    case 'workdays':
      return repeatEvery('week', day, { weekdays: WORKDAYS });
    default:
      return repeatEvery(option, day);
  }
}
