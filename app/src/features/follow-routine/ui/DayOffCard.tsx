import { isDayOff, setDayOff, useDaysOff } from '@/entities/habit';
import type { Day } from '@/shared/lib';
import { Card, SwitchRow } from '@/shared/ui';

interface Props {
  day: Day;
  today: Day;
}

export function DayOffCard({ day, today }: Props) {
  return (
    <Card>
      <SwitchRow
        label={day === today ? 'Hoje é folga' : 'Folga neste dia'}
        hint="Sem lembretes da rotina e sem quebrar a sequência."
        value={isDayOff(useDaysOff(), day)}
        onChange={(off) => setDayOff(day, off)}
      />
    </Card>
  );
}
