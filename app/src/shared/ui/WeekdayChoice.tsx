import { WEEKDAYS_SHORT } from '../lib/calendar';
import { Choice } from './Choice';

const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

interface Props {
  label?: string;
  selected: readonly number[];
  onChange: (weekdays: number[]) => void;
  allowNone?: boolean;
}

export function WeekdayChoice({
  label = 'Dias da semana',
  selected,
  onChange,
  allowNone = false,
}: Props) {
  return (
    <Choice
      label={label}
      options={MONDAY_FIRST.map((weekday) => ({
        value: weekday,
        label: WEEKDAYS_SHORT[weekday]!,
      }))}
      isSelected={(weekday) => selected.includes(weekday)}
      onSelect={(weekday) => {
        const next = selected.includes(weekday)
          ? selected.filter((other) => other !== weekday)
          : [...selected, weekday].sort((a, b) => a - b);
        if (allowNone || next.length > 0) {
          onChange(next);
        }
      }}
    />
  );
}
