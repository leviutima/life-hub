import { View } from 'react-native';
import { formatPercent } from '@/shared/lib';
import { Alert, Button } from '@/shared/ui';
import { useSendBook } from '../model/use-send-book';

interface Props {
  id: string;
  label: string;
  variant?: 'primary' | 'secondary';
  onSent?: () => void;
}

export function SendBookButton({ id, label, variant, onSent }: Props) {
  const { share, problem, send } = useSendBook();
  return (
    <View style={{ gap: 12 }}>
      {problem && (
        <Alert tone="error" title="O livro não foi enviado">
          {problem}
        </Alert>
      )}
      <Button
        variant={variant}
        loading={share !== null}
        onPress={() => void send(id).then((sent) => sent && onSent?.())}
      >
        {share === null ? label : `Enviando ${formatPercent(share * 100)}`}
      </Button>
    </View>
  );
}
