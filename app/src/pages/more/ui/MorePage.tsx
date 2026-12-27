import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { UpdateNotice, VersionCard } from '@/features/app-update';
import { SyncCard } from '@/features/sync-status';
import {
  AccountIcon,
  ComputerIcon,
  HabitIcon,
  MenuRow,
  Screen,
  ServerIcon,
} from '@/shared/ui';

export function MorePage() {
  const router = useRouter();
  return (
    <Screen title="Mais">
      <View style={{ gap: 12 }}>
        <MenuRow
          icon={HabitIcon}
          title="Hábitos"
          detail="Todos, inclusive os pausados"
          onPress={() => router.push('/habits')}
        />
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
        <MenuRow
          icon={AccountIcon}
          title="Conta"
          onPress={() => router.push('/account')}
        />
      </View>
      <SyncCard />
      <UpdateNotice />
      <VersionCard />
    </Screen>
  );
}
