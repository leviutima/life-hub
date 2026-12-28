import { useRouter } from 'expo-router';
import { UpdateNotice, VersionCard } from '@/features/app-update';
import { SyncCard } from '@/features/sync-status';
import {
  AccountIcon,
  Card,
  ComputerIcon,
  HabitIcon,
  ImpulseIcon,
  MenuRow,
  Rows,
  Screen,
  ServerIcon,
} from '@/shared/ui';

export function MorePage() {
  const router = useRouter();
  return (
    <Screen title="Mais">
      <Card content="rows">
        <Rows>
          <MenuRow
            icon={ComputerIcon}
            title="Computador"
            detail="Ligar, desligar e reiniciar"
            onPress={() => router.push('/computer')}
          />
          <MenuRow
            icon={ServerIcon}
            title="Servidor"
            detail="Uso, aplicações e backup"
            onPress={() => router.push('/server')}
          />
        </Rows>
      </Card>
      <Card content="rows">
        <Rows>
          <MenuRow
            icon={HabitIcon}
            title="Hábitos"
            detail="Todos, inclusive os pausados"
            onPress={() => router.push('/habits')}
          />
          <MenuRow
            icon={ImpulseIcon}
            title="Impulsos"
            detail="Regras, progresso e prêmios"
            onPress={() => router.push('/impulses')}
          />
          <MenuRow
            icon={AccountIcon}
            title="Conta"
            onPress={() => router.push('/account')}
          />
        </Rows>
      </Card>
      <SyncCard />
      <UpdateNotice />
      <VersionCard />
    </Screen>
  );
}
