import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatPercent } from '@/shared/lib';
import { Meter, Text } from '@/shared/ui';
import type { ShelvedBook } from '../model/book';
import { BookCover } from './BookCover';

export function BookRow({ book, percent }: ShelvedBook) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Abre o livro"
      onPress={() =>
        router.push({ pathname: '/book/[id]', params: { id: book.id } })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <BookCover book={book} width={44} />
      <View style={styles.text}>
        <Text medium numberOfLines={2}>
          {book.title}
        </Text>
        {book.author !== '' && (
          <Text variant="small" tone="mutedForeground" numberOfLines={1}>
            {book.author}
          </Text>
        )}
        {book.status === 'reading' && (
          <View style={styles.progress}>
            <View style={styles.meter}>
              <Meter label="Progresso" percent={percent} accent="book" />
            </View>
            <Text variant="small" medium>
              {formatPercent(Math.floor(percent))}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1, gap: 2 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  meter: { flex: 1 },
});
