import { useEffect } from 'react';
import {
  importBooks,
  seenIn,
  summaryOf,
  type BookImport,
} from '@/entities/reader';
import { synchronizer } from '@/shared/records';
import { Alert, Button, Card, Meter, Text } from '@/shared/ui';
import { useAddressForm } from '../model/use-address-form';
import { AddressField } from './AddressField';

export function ImportCard({ latest }: { latest: BookImport | null }) {
  const { field, button, sending, problem } = useAddressForm(importBooks);
  const added = latest?.added ?? 0;

  useEffect(() => {
    if (added > 0) {
      void synchronizer.refresh();
    }
  }, [added]);

  if (latest?.state === 'running') {
    return <RunningCard current={latest} />;
  }
  return (
    <Card content="fields">
      <Text variant="heading">Trazer os livros do leitor</Text>
      <Text tone="mutedForeground">
        Copia para a estante os EPUBs que já estão nele. Nada muda no leitor.
        Abra Transferência nele e escreva aqui o endereço IP que aparece.
      </Text>
      {latest?.state === 'finished' && !problem && (
        <Alert title="Pronto">{summaryOf(latest)}</Alert>
      )}
      {latest?.state === 'interrupted' && !problem && (
        <Alert tone="error" title="A cópia parou no meio">
          O que já chegou está na estante. Abra Transferência no leitor e toque
          no botão para continuar.
        </Alert>
      )}
      {problem && (
        <Alert tone="error" title="Não consegui trazer os livros">
          {problem}
        </Alert>
      )}
      <AddressField {...field} />
      <Button {...button}>
        {sending
          ? 'Procurando o leitor'
          : latest?.state === 'interrupted'
            ? 'Continuar'
            : 'Trazer os livros'}
      </Button>
    </Card>
  );
}

function RunningCard({ current }: { current: BookImport }) {
  const { total } = current;
  const seen = seenIn(current);
  return (
    <Card>
      <Text variant="heading">Trazendo os livros</Text>
      <Text>
        {total === null
          ? 'Procurando os livros no leitor'
          : `${seen} de ${total}`}
      </Text>
      <Meter
        label="Livros trazidos"
        percent={total ? (seen / total) * 100 : 0}
      />
      <Text tone="mutedForeground">
        Deixe a tela de Transferência aberta no leitor. Você pode sair daqui: o
        servidor continua sozinho.
      </Text>
    </Card>
  );
}
