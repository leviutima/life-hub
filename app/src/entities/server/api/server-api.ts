import { useQuery } from '@tanstack/react-query';
import { lifeHub } from '@/shared/api';
import { historySchema, serverSchema } from '../model/server';

const SERVER_REFRESH_MS = 5000;
const HISTORY_REFRESH_MS = 60_000;

export function useServer(visible: boolean) {
  return useQuery({
    queryKey: ['server'],
    queryFn: () => lifeHub.get('/server', serverSchema),
    refetchInterval: SERVER_REFRESH_MS,
    subscribed: visible,
  });
}

export function useServerHistory(visible: boolean) {
  return useQuery({
    queryKey: ['server', 'history'],
    queryFn: () => lifeHub.get('/server/history?hours=1', historySchema),
    refetchInterval: HISTORY_REFRESH_MS,
    subscribed: visible,
  });
}
