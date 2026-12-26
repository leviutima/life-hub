import Constants from 'expo-constants';
import { SignOutButton } from '@/features/sign-out';
import { useSession } from '@/shared/session';
import { Card, Row, Screen } from '@/shared/ui';

export function AccountPage() {
  const { username, canControlPower } = useSession();
  return (
    <Screen back title="Conta">
      <Card>
        <Row label="Usuário">{username}</Row>
        <Row label="Ligar e desligar">
          {canControlPower ? 'Permitido' : 'Só pode ver'}
        </Row>
        <Row label="Versão">{Constants.expoConfig?.version ?? '-'}</Row>
      </Card>
      <SignOutButton />
    </Screen>
  );
}
