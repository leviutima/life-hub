import { useState } from 'react';
import { addressIn, lastAddress, rememberAddress } from '@/entities/reader';
import { ApiError } from '@/shared/api';

export function useAddressForm(send: (address: string) => Promise<void>) {
  const [text, setText] = useState(lastAddress);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const address = addressIn(text);

  const submit = async () => {
    if (!address || sending) {
      return;
    }
    setSending(true);
    setProblem(null);
    try {
      await send(address);
      rememberAddress(address);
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

  return {
    field: { value: text, onChange: setText, onSubmit: () => void submit() },
    button: {
      loading: sending,
      disabled: !address,
      onPress: () => void submit(),
    },
    sending,
    problem,
  };
}
