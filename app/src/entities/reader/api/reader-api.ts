import { useQuery } from '@tanstack/react-query';
import { lifeHub, queryClient } from '@/shared/api';
import { readerSchema } from '../model/reader';

const KEY = ['reader'];

export function useReader() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => lifeHub.get('/reader-access', readerSchema),
  });
}

export async function connectReader(address: string): Promise<void> {
  queryClient.setQueryData(
    KEY,
    await lifeHub.post('/reader-access', { address }, readerSchema),
  );
}

export async function disconnectReader(): Promise<void> {
  await lifeHub.delete('/reader-access');
  await queryClient.invalidateQueries({ queryKey: KEY });
}
