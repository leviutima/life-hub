import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { pageAt, percentAt, setBookProgress, type Book } from '@/entities/book';
import { formatAmount, formatPercent, parseAmount } from '@/shared/lib';
import { Button, Card, Field, Input, Meter, Text } from '@/shared/ui';

interface Props {
  book: Book;
  percent: number;
}

export function ProgressCard({ book, percent }: Props) {
  const { pages } = book;
  const current = pages ? pageAt(percent, pages) : Math.floor(percent);
  const last = pages ?? 100;
  const [text, setText] = useState(formatAmount(current));
  const value = parseAmount(text);
  const valid = value !== null && value >= 0 && value <= last;
  const save = () => {
    if (valid) {
      setBookProgress(book.id, pages ? percentAt(value, pages) : value);
    }
  };
  return (
    <Card>
      <Text variant="value">{formatPercent(Math.floor(percent))}</Text>
      <Meter label="Progresso" percent={percent} accent="book" />
      {book.status === 'done' ? (
        <Text tone="mutedForeground">Livro terminado.</Text>
      ) : (
        <Field
          label={pages ? 'Página em que parei' : 'Quanto já li, em %'}
          hint={
            pages ? `O livro tem ${formatAmount(pages)} páginas.` : undefined
          }
          error={
            valid
              ? undefined
              : `Escreva um número de 0 a ${formatAmount(last)}.`
          }
        >
          <View style={styles.row}>
            <Input
              accessibilityLabel={
                pages ? 'Página em que parei' : 'Porcentagem lida'
              }
              value={text}
              keyboardType="numeric"
              maxLength={7}
              selectTextOnFocus
              returnKeyType="done"
              onChangeText={setText}
              onSubmitEditing={save}
              style={styles.grow}
            />
            <Button disabled={!valid || value === current} onPress={save}>
              Salvar
            </Button>
          </View>
        </Field>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  grow: { flex: 1, minWidth: 0 },
});
