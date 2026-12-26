import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { dayOf, momentOf, timeOf, type Day } from '../lib/calendar';

const NOON = '12:00';
const DEFAULT_TIME = '09:00';

export function pickDay(current: Day | null, onPick: (day: Day) => void): void {
  DateTimePickerAndroid.open({
    mode: 'date',
    value: new Date(momentOf(current ?? dayOf(Date.now()), NOON)),
    onValueChange: (_event, date) => onPick(dayOf(date)),
  });
}

export function pickTime(
  current: string | null,
  onPick: (time: string) => void,
): void {
  DateTimePickerAndroid.open({
    mode: 'time',
    is24Hour: true,
    value: new Date(momentOf(dayOf(Date.now()), current ?? DEFAULT_TIME)),
    onValueChange: (_event, date) => onPick(timeOf(date)),
  });
}
