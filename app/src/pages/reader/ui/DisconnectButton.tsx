import { useState } from 'react';
import { disconnectReader } from '@/entities/reader';
import { Alert, Button, Dialog } from '@/shared/ui';

export function DisconnectButton() {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
      {failed && (
        <Alert tone="error" title="O leitor continua conectado">
          O servidor não respondeu. Tente de novo.
        </Alert>
      )}
      <Button variant="ghost" onPress={() => setAsking(true)}>
        Desconectar
      </Button>
      <Dialog
        open={asking}
        title="Desconectar o leitor?"
        description="Ele deixa de baixar livros e de mandar o progresso. Os livros continuam na estante e no leitor."
        onClose={() => setAsking(false)}
      >
        <Button
          onPress={() => {
            setAsking(false);
            setFailed(false);
            disconnectReader().catch(() => setFailed(true));
          }}
        >
          Desconectar
        </Button>
        <Button variant="secondary" onPress={() => setAsking(false)}>
          Voltar
        </Button>
      </Dialog>
    </>
  );
}
