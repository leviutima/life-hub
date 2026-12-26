import Constants from 'expo-constants';
import { session, useSession } from '@/shared/session';
import { Button, Card, Row, Screen } from '@/shared/ui';

export function AccountPage() {
  const { username, canControlPower } = useSession();
  return (
    <Screen title="Conta">
      <Card>
        <Row label="Usuário">{username}</Row>
        <Row label="Ligar e desligar">
          {canControlPower ? 'Permitido' : 'Só pode ver'}
        </Row>
        <Row label="Versão">{Constants.expoConfig?.version ?? '-'}</Row>
      </Card>
      <Button variant="secondary" onPress={() => void session.signOut()}>
        Sair
      </Button>
    </Screen>
  );
}
