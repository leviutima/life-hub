import { StyleSheet, View } from 'react-native';
import {
  conversation,
  useConversation,
  type Message,
} from '@/entities/conversation';
import { Button } from '@/shared/ui';

export function AnswerActions({ message }: { message: Message }) {
  const { pending, undo } = useConversation();
  const { question, confirmation, undo: action } = message.card;
  if (confirmation && confirmation.id === pending) {
    return (
      <View style={styles.pair}>
        <Button
          variant="secondary"
          style={styles.half}
          onPress={() => void conversation.dismiss(confirmation.id)}
        >
          Cancelar
        </Button>
        <Button
          accessibilityHint={confirmation.title}
          style={styles.half}
          onPress={() => void conversation.confirm(confirmation.id)}
        >
          Confirmar
        </Button>
      </View>
    );
  }
  if (question && question.id === pending) {
    return (
      <View style={styles.options}>
        {question.options.map(({ id, label }) => (
          <Button
            key={id}
            variant="secondary"
            onPress={() => void conversation.choose(question.id, id, label)}
          >
            {label}
          </Button>
        ))}
      </View>
    );
  }
  if (action && undo.includes(action)) {
    return (
      <Button
        variant="secondary"
        onPress={() => void conversation.undo(action)}
      >
        Desfazer
      </Button>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  options: { gap: 8 },
});
