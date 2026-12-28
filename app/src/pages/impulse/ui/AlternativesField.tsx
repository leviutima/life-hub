import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MAX_ALTERNATIVES } from '@/entities/impulse';
import { Button, Chip, Field, Input } from '@/shared/ui';

const MAX_LENGTH = 120;

interface Props {
  alternatives: readonly string[];
  onChange: (alternatives: string[]) => void;
}

export function AlternativesField({ alternatives, onChange }: Props) {
  const [text, setText] = useState('');
  const next = text.trim();
  const full = alternatives.length >= MAX_ALTERNATIVES;
  const ready = next !== '' && !full;
  const add = () => {
    if (ready) {
      if (!alternatives.includes(next)) {
        onChange([...alternatives, next]);
      }
      setText('');
    }
  };
  return (
    <Field
      label="O que fazer no lugar"
      hint={
        full
          ? `São no máximo ${MAX_ALTERNATIVES}. Tire uma para pôr outra.`
          : 'Coisas fáceis e gostosas, que dê para começar na hora.'
      }
    >
      {alternatives.length > 0 && (
        <View style={styles.list}>
          {alternatives.map((alternative) => (
            <Chip
              key={alternative}
              onRemove={() =>
                onChange(alternatives.filter((other) => other !== alternative))
              }
            >
              {alternative}
            </Chip>
          ))}
        </View>
      )}
      <View style={styles.row}>
        <Input
          value={text}
          editable={!full}
          onChangeText={setText}
          maxLength={MAX_LENGTH}
          returnKeyType="done"
          submitBehavior="submit"
          onSubmitEditing={add}
          style={styles.input}
        />
        <Button variant="secondary" disabled={!ready} onPress={add}>
          Incluir
        </Button>
      </View>
    </Field>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 4 },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1 },
});
