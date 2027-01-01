import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addressIn, connectReader } from '@/entities/reader';
import { ApiError } from '@/shared/api';
import { Alert, Button, Card, Field, Input, Text } from '@/shared/ui';

const STEPS = [
  'No leitor, abra Transferência e escolha Entrar em uma rede.',
  'Entre no Wi-Fi de casa, o mesmo do servidor.',
  'Deixe essa tela aberta e escreva aqui o endereço IP que aparece nela.',
];

export function ConnectForm({ again = false }: { again?: boolean }) {
  const [open, setOpen] = useState(!again);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const address = addressIn(text);

  if (!open) {
    return (
      <Button variant="secondary" onPress={() => setOpen(true)}>
        Conectar de novo
      </Button>
    );
  }

  const submit = async () => {
    if (!address) {
      return;
    }
    setSending(true);
    setProblem(null);
    try {
      await connectReader(address);
      setOpen(!again);
      setText('');
    } catch (error) {
      setProblem(
        error instanceof ApiError && error.code === 'reader_unreachable'
          ? 'O leitor não respondeu nesse endereço. Veja se a tela de Transferência continua aberta.'
          : 'O servidor não respondeu. Veja a conexão e tente de novo.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <Card content="fields">
      <View style={styles.intro}>
        <Text variant="heading">Conectar o leitor</Text>
        <Text tone="mutedForeground">
          O servidor configura o CrossPoint sozinho, sem mexer nos livros que já
          estão nele. A sincronização que estiver configurada é trocada por
          esta.
        </Text>
      </View>
      <View style={styles.steps}>
        {STEPS.map((step, index) => (
          <View key={step} style={styles.step}>
            <Text medium>{index + 1}</Text>
            <Text style={styles.grow}>{step}</Text>
          </View>
        ))}
      </View>
      <Field label="Endereço do leitor">
        <Input
          value={text}
          placeholder="192.168.0.50"
          keyboardType="numeric"
          maxLength={40}
          returnKeyType="done"
          onChangeText={setText}
          onSubmitEditing={() => void submit()}
        />
      </Field>
      {problem && (
        <Alert tone="error" title="Não consegui conectar">
          {problem}
        </Alert>
      )}
      <Button
        loading={sending}
        disabled={!address}
        onPress={() => void submit()}
      >
        {sending ? 'Configurando' : 'Conectar'}
      </Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 4 },
  steps: { gap: 10 },
  step: { flexDirection: 'row', gap: 12 },
  grow: { flex: 1 },
});
