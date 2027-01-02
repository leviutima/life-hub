import { useQuery } from '@tanstack/react-query';
import { lifeHub, queryClient } from '@/shared/api';
import { readerSchema } from '../model/reader';

const KEY = ['reader'];
const IMPORT_CLOCK_MS = 2000;

export function useReader() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => lifeHub.get('/reader-access', readerSchema),
    refetchInterval: ({ state }) =>
      state.data?.import?.state === 'running' ? IMPORT_CLOCK_MS : false,
  });
}

export async function connectReader(address: string): Promise<void> {
  queryClient.setQueryData(
    KEY,
    await lifeHub.post('/reader-access', { address }, readerSchema),
  );
}

export async function importBooks(address: string): Promise<void> {
  queryClient.setQueryData(
    KEY,
    await lifeHub.post('/reader-access/import', { address }, readerSchema),
  );
}

export async function disconnectReader(): Promise<void> {
  await lifeHub.delete('/reader-access');
  await queryClient.invalidateQueries({ queryKey: KEY });
}
