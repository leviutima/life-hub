import { WEEKDAYS_SHORT } from '@/shared/lib/calendar';
import type { ImpulseData } from './impulse';

const WEEK_DAYS = 7;

export function describeRule({
  freeDays,
  archived,
}: Pick<ImpulseData, 'freeDays' | 'archived'>): string {
  if (archived) {
    return 'Pausado';
  }
  if (freeDays.length === 0) {
    return 'Nenhum dia livre';
  }
  if (freeDays.length === WEEK_DAYS) {
    return 'Todos os dias livres';
  }
  return `Livre: ${freeDays.map((day) => WEEKDAYS_SHORT[day]).join(', ')}`;
}
