import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { connectReader } from '@/entities/reader';
import { Alert, Button, Card, Text } from '@/shared/ui';
import { useAddressForm } from '../model/use-address-form';
import { AddressField } from './AddressField';

const STEPS = [
  'No leitor, abra Transferência e escolha Entrar em uma rede.',
  'Entre no Wi-Fi de casa, o mesmo do servidor.',
  'Deixe essa tela aberta e escreva aqui o endereço IP que aparece nela.',
];

export function ConnectForm({ again = false }: { again?: boolean }) {
  const [open, setOpen] = useState(!again);
  const { field, button, sending, problem } = useAddressForm(
    async (address) => {
      await connectReader(address);
      setOpen(!again);
    },
  );

  if (!open) {
    return (
      <Button variant="secondary" onPress={() => setOpen(true)}>
        Conectar de novo
      </Button>
    );
  }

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
      <AddressField {...field} />
      {problem && (
        <Alert tone="error" title="Não consegui conectar">
          {problem}
        </Alert>
      )}
      <Button {...button}>{sending ? 'Configurando' : 'Conectar'}</Button>
    </Card>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 4 },
  steps: { gap: 10 },
  step: { flexDirection: 'row', gap: 12 },
  grow: { flex: 1 },
});
