import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { lifeHub } from '@/shared/api';
import {
  commandSchema,
  computerSchema,
  type PowerAction,
} from '../model/computer';

const COMPUTER_KEY = ['computer'];
const COMPUTER_REFRESH_MS = 2000;

export function useComputer(visible: boolean) {
  return useQuery({
    queryKey: COMPUTER_KEY,
    queryFn: () => lifeHub.get('/computer', computerSchema),
    refetchInterval: COMPUTER_REFRESH_MS,
    subscribed: visible,
  });
}

export function useRequestPower() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (action: PowerAction) =>
      lifeHub.post('/computer/commands', { action }, commandSchema),
    onSettled: () => queries.invalidateQueries({ queryKey: COMPUTER_KEY }),
  });
}

export function useCancelPower() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (commandId: string) =>
      lifeHub.delete(`/computer/commands/${commandId}`),
    onSettled: () => queries.invalidateQueries({ queryKey: COMPUTER_KEY }),
  });
}
