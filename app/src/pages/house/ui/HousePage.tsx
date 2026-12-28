import { useIsFocused, useRouter } from 'expo-router';
import { useComputer } from '@/entities/computer';
import { useServer } from '@/entities/server';
import { PowerCard } from '@/features/control-power';
import { ConnectionAlert, Screen, SectionHeader } from '@/shared/ui';
import { ServerCard } from './ServerCard';

export function HousePage() {
  const router = useRouter();
  const visible = useIsFocused();
  const computer = useComputer(visible);
  const server = useServer(visible);
  const error = computer.error ?? server.error;
  return (
    <Screen title="Casa" loading={!computer.data && !server.data && !error}>
      {error && <ConnectionAlert error={error} />}
      {computer.data && (
        <>
          <SectionHeader
            title="Computador"
            action={{
              label: 'Ver pedidos',
              onPress: () => router.push('/computer'),
            }}
          />
          <PowerCard computer={computer.data} reachable={!computer.error} />
        </>
      )}
      {server.data && (
        <>
          <SectionHeader
            title="Servidor"
            action={{
              label: 'Ver detalhes',
              onPress: () => router.push('/server'),
            }}
          />
          <ServerCard server={server.data} />
        </>
      )}
    </Screen>
  );
}
