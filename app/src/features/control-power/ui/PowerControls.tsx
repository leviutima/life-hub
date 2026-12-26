import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  useCancelPower,
  useRequestPower,
  type PowerAction,
  type PowerStatus,
} from '@/entities/computer';
import { Alert, Button, Dialog, PowerIcon } from '@/shared/ui';
import { confirmations, powerErrorMessage } from '../model/power-message';

interface Props {
  status: PowerStatus;
  allowed: boolean;
  reachable: boolean;
}

export function PowerControls({ status, allowed, reachable }: Props) {
  const request = useRequestPower();
  const cancel = useCancelPower();
  const [asking, setAsking] = useState<'SHUTDOWN' | 'RESTART' | null>(null);
  const [shown, setShown] = useState<'SHUTDOWN' | 'RESTART'>('SHUTDOWN');

  if (!allowed) {
    return (
      <Alert title="Sua conta só pode ver">
        Para ligar e desligar, ela precisa da role admin-hub no Gatehouse.
      </Alert>
    );
  }

  const ask = (action: 'SHUTDOWN' | 'RESTART') => {
    setShown(action);
    setAsking(action);
  };
  const send = (action: PowerAction) => {
    setAsking(null);
    cancel.reset();
    request.mutate(action);
  };
  const error = request.error ?? cancel.error;
  const blocked = !reachable || request.isPending;
  const { title, description, confirm } = confirmations[shown];
  const waiting = ['starting', 'stopping', 'restarting'].includes(status.kind);
  if (waiting && !error) {
    return null;
  }

  return (
    <View style={styles.controls}>
      {error && (
        <Alert tone="error" title="Não deu certo">
          {powerErrorMessage(error)}
        </Alert>
      )}
      {(status.kind === 'sending' || status.kind === 'counting') && (
        <Button
          variant="secondary"
          disabled={!reachable}
          loading={cancel.isPending}
          onPress={() => {
            request.reset();
            cancel.mutate(status.commandId);
          }}
        >
          Cancelar
        </Button>
      )}
      {status.kind === 'off' && (
        <Button
          icon={PowerIcon}
          loading={request.isPending}
          disabled={blocked}
          onPress={() => send('WAKE')}
        >
          Ligar
        </Button>
      )}
      {status.kind === 'on' && (
        <View style={styles.pair}>
          <Button
            icon={PowerIcon}
            style={styles.half}
            loading={request.isPending}
            disabled={blocked}
            onPress={() => ask('SHUTDOWN')}
          >
            Desligar
          </Button>
          <Button
            variant="secondary"
            style={styles.half}
            disabled={blocked}
            onPress={() => ask('RESTART')}
          >
            Reiniciar
          </Button>
        </View>
      )}
      <Dialog
        open={asking !== null && status.kind === 'on'}
        title={title}
        description={description}
        onClose={() => setAsking(null)}
      >
        <Button disabled={blocked} onPress={() => send(shown)}>
          {confirm}
        </Button>
        <Button variant="secondary" onPress={() => setAsking(null)}>
          Voltar
        </Button>
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: 12 },
  pair: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
});
