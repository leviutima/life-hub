import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { BookRow, shelvesOf, useBookProgress, useBooks } from '@/entities/book';
import { BookIcon, Section, Text } from '@/shared/ui';

const MOST_SHOWN = 2;

export function BooksCard() {
  const router = useRouter();
  const { reading, queue } = shelvesOf(useBooks(), useBookProgress());
  return (
    <Section
      title="Livros"
      badge={{ icon: BookIcon, accent: 'book' }}
      action={{ label: 'Ver estante', onPress: () => router.push('/books') }}
    >
      {reading.slice(0, MOST_SHOWN).map((item) => (
        <BookRow key={item.book.id} {...item} />
      ))}
      {reading.length === 0 && (
        <Text key="empty" tone="mutedForeground" style={styles.empty}>
          {queue[0]
            ? `Nada em leitura. O próximo da fila é ${queue[0].book.title}.`
            : 'Nada em leitura. Adicione o primeiro livro na estante.'}
        </Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({ empty: { paddingBottom: 10 } });
