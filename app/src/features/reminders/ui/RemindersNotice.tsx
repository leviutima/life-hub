import { Linking } from 'react-native';
import { Alert, Button, Card } from '@/shared/ui';
import { useRemindersBlocked } from '../model/use-reminders';

export function RemindersNotice() {
  if (!useRemindersBlocked()) {
    return null;
  }
  return (
    <Card>
      <Alert title="Os lembretes não vão tocar">
        O Android está bloqueando as notificações do Life Hub.
      </Alert>
      <Button variant="secondary" onPress={() => void Linking.openSettings()}>
        Abrir ajustes
      </Button>
    </Card>
  );
}
