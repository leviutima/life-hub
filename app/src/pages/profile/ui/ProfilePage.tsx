import { UpdateNotice, VersionCard } from '@/features/app-update';
import { SignOutButton } from '@/features/sign-out';
import { SyncCard } from '@/features/sync-status';
import { VoiceCard } from '@/features/talk';
import { useSession } from '@/shared/session';
import { Card, Row, Screen } from '@/shared/ui';

export function ProfilePage() {
  const { username, canControlPower } = useSession();
  return (
    <Screen title="Perfil">
      <Card>
        <Row label="Usuário">{username}</Row>
        <Row label="Ligar e desligar o computador">
          {canControlPower ? 'Permitido' : 'Só pode ver'}
        </Row>
      </Card>
      <SyncCard />
      <VoiceCard />
      <UpdateNotice />
      <VersionCard />
      <SignOutButton />
    </Screen>
  );
}
