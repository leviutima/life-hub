import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  BookCover,
  BookRow,
  shelvesOf,
  useBookProgress,
  useBooks,
  type ShelvedBook,
} from '@/entities/book';
import { AddBook } from '@/features/add-book';
import { SyncNotice } from '@/features/sync-status';
import {
  Card,
  MenuRow,
  ReaderIcon,
  Screen,
  Section,
  SectionHeader,
  Text,
} from '@/shared/ui';

export function BooksPage() {
  const router = useRouter();
  const books = useBooks();
  const { reading, queue, done } = shelvesOf(books, useBookProgress());
  return (
    <Screen back title="Livros" floating={<AddBook />}>
      <SyncNotice />
      {books.length === 0 && (
        <Card>
          <Text variant="heading">Qual é o próximo livro?</Text>
          <Text tone="mutedForeground">
            Toque no + para enviar um EPUB ou anotar um livro de papel.
          </Text>
        </Card>
      )}
      {reading.length > 0 && (
        <Section title="Lendo">
          {reading.map((item) => (
            <BookRow key={item.book.id} {...item} />
          ))}
        </Section>
      )}
      {queue.length > 0 && (
        <Section title="Na fila" count={queue.length}>
          {queue.map((item) => (
            <BookRow key={item.book.id} {...item} />
          ))}
        </Section>
      )}
      {done.length > 0 && (
        <>
          <SectionHeader title="Lidos" count={done.length} />
          <View style={styles.covers}>
            {done.map((item) => (
              <DoneBook key={item.book.id} {...item} />
            ))}
          </View>
        </>
      )}
      <Card content="rows">
        <MenuRow
          icon={ReaderIcon}
          title="Leitor"
          detail="Livros e progresso no seu e-reader"
          onPress={() => router.push('/reader')}
        />
      </Card>
    </Screen>
  );
}

function DoneBook({ book }: ShelvedBook) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={book.title}
      accessibilityHint="Abre o livro"
      onPress={() =>
        router.push({ pathname: '/book/[id]', params: { id: book.id } })
      }
      style={({ pressed }) => pressed && styles.pressed}
    >
      <BookCover book={book} width={96} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  covers: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  pressed: { opacity: 0.6 },
});
