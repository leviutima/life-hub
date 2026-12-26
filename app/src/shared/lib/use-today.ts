import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { dayOf, type Day } from './calendar';

const CHECK_MS = 30_000;

export function useToday(): Day {
  const [today, setToday] = useState(() => dayOf(Date.now()));
  useEffect(() => {
    const check = () => setToday(dayOf(Date.now()));
    const timer = setInterval(check, CHECK_MS);
    const subscription = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return today;
}
