import { useEffect, useState } from 'react';
import { Text } from '@/shared/ui';
import { clockOf } from '../model/clock';

const EVERY_MS = 200;

export function RecordingTime() {
  const [startedAt] = useState(Date.now);
  const [now, setNow] = useState(startedAt);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), EVERY_MS);
    return () => clearInterval(timer);
  }, []);
  return <Text medium>{clockOf(now - startedAt)}</Text>;
}
