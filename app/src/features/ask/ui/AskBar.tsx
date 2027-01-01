import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { conversation, useConversation } from '@/entities/conversation';
import { IconButton, Input, SendIcon } from '@/shared/ui';

const LONGEST_TEXT = 500;

export function AskBar({ whenEmpty }: { whenEmpty: ReactNode }) {
  const { sending } = useConversation();
  const [text, setText] = useState('');
  const canSend = (written: string) =>
    written.trim() !== '' && sending === null;
  const send = (written: string) => {
    if (canSend(written)) {
      setText('');
      void conversation.say(written);
    }
  };
  return (
    <View style={styles.bar}>
      <Input
        accessibilityLabel="Escrever um pedido"
        placeholder="Escreva um pedido"
        value={text}
        onChangeText={setText}
        maxLength={LONGEST_TEXT}
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={({ nativeEvent }) => send(nativeEvent.text)}
        style={styles.input}
      />
      {text.trim() === '' ? (
        whenEmpty
      ) : (
        <IconButton
          icon={SendIcon}
          label="Enviar"
          filled
          disabled={!canSend(text)}
          onPress={() => send(text)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, borderRadius: 24, paddingHorizontal: 18 },
});
