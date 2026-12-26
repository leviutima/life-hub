import { useState } from 'react';
import { clearReminders } from '@/features/reminders';
import { records, useRecordsState } from '@/shared/records';
import { session } from '@/shared/session';
import { Button, Dialog } from '@/shared/ui';

async function leave(): Promise<void> {
  try {
    await records.wipe();
    await clearReminders();
  } finally {
    await session.signOut();
  }
}

export function SignOutButton() {
  const { pending } = useRecordsState();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        onPress={() => (pending > 0 ? setAsking(true) : void leave())}
      >
        Sair
      </Button>
      <Dialog
        open={asking}
        title="Sair e perder o que não foi enviado?"
        description={`${
          pending === 1
            ? '1 mudança ainda não chegou'
            : `${pending} mudanças ainda não chegaram`
        } ao servidor. Sair apaga os dados deste celular.`}
        onClose={() => setAsking(false)}
      >
        <Button onPress={() => void leave()}>Sair mesmo assim</Button>
        <Button variant="secondary" onPress={() => setAsking(false)}>
          Voltar
        </Button>
      </Dialog>
    </>
  );
}
