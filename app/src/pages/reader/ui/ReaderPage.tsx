import { useReader, type Reader } from '@/entities/reader';
import { formatAgo, useNow } from '@/shared/lib';
import { Alert, Button, Card, Row, Screen, Text } from '@/shared/ui';
import { ConnectForm } from './ConnectForm';
import { DisconnectButton } from './DisconnectButton';
import { ImportCard } from './ImportCard';

const CLOCK_MS = 30_000;

export function ReaderPage() {
  const { data: reader, isPending, refetch } = useReader();
  return (
    <Screen back title="Leitor" loading={isPending}>
      {reader ? (
        <ReaderContent reader={reader} />
      ) : (
        <>
          <Alert tone="error" title="O servidor não respondeu">
            Veja a conexão e tente de novo.
          </Alert>
          <Button variant="secondary" onPress={() => void refetch()}>
            Tentar de novo
          </Button>
        </>
      )}
    </Screen>
  );
}

function ReaderContent({ reader }: { reader: Reader }) {
  const now = useNow(CLOCK_MS);
  const { available, connectedAt, seenAt } = reader;
  if (!available) {
    return (
      <Card>
        <Text variant="heading">Ainda não dá para conectar</Text>
        <Text tone="mutedForeground">
          O servidor ainda não foi preparado para receber um leitor.
        </Text>
      </Card>
    );
  }
  if (!connectedAt) {
    return <ConnectForm />;
  }
  return (
    <>
      <Card>
        <Text variant="heading">Leitor conectado</Text>
        <Row label="Última conversa">
          {seenAt ? formatAgo(seenAt, now) : 'Nenhuma ainda'}
        </Row>
      </Card>
      <ImportCard latest={reader.import} />
      <Card>
        <Text variant="heading">Baixar um livro</Text>
        <Text tone="mutedForeground">
          No leitor, abra o Navegador OPDS e escolha Life Hub. Aparecem os
          livros da estante que têm arquivo.
        </Text>
      </Card>
      <Card>
        <Text variant="heading">Mandar o progresso</Text>
        <Text tone="mutedForeground">
          Com o livro aberto, entre no menu e toque em Sincronizar progresso. A
          página chega aqui na estante.
        </Text>
      </Card>
      <ConnectForm again />
      <DisconnectButton />
    </>
  );
}
