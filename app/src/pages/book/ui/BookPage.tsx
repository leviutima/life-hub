import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import {
  BOOK_STATUSES,
  BookCover,
  books,
  percentOf,
  removeBook,
  setBookStatus,
  useBook,
  useBookProgress,
  type Book,
} from '@/entities/book';
import { SendBookButton } from '@/features/add-book';
import {
  dayOf,
  formatBytes,
  formatDay,
  momentOf,
  useToday,
} from '@/shared/lib';
import {
  Card,
  Chip,
  Choice,
  DraftInput,
  Field,
  pickDay,
  RemoveButton,
  Screen,
  Text,
} from '@/shared/ui';
import { PagesField } from './PagesField';
import { ProgressCard } from './ProgressCard';

const NOON = '12:00';

export function BookPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const book = useBook(id);
  return (
    <Screen back title="Livro">
      {book ? (
        <BookForm key={book.id} book={book} />
      ) : (
        <Text tone="mutedForeground">Este livro não está na estante.</Text>
      )}
    </Screen>
  );
}

function BookForm({ book }: { book: Book }) {
  const router = useRouter();
  const today = useToday();
  const progress = useBookProgress().find(({ bookId }) => bookId === book.id);
  const update = (changes: Partial<Book>) => books.update(book.id, changes);
  return (
    <>
      <View style={styles.header}>
        <BookCover book={book} width={112} />
        <View style={styles.names}>
          <Text variant="heading">{book.title}</Text>
          {book.author !== '' && (
            <Text tone="mutedForeground">{book.author}</Text>
          )}
        </View>
      </View>
      <ProgressCard
        key={`${book.status}/${book.pages}/${progress?.at}`}
        book={book}
        percent={percentOf(book, progress)}
      />
      <Card content="fields">
        <Choice
          label="Situação"
          options={BOOK_STATUSES}
          isSelected={(value) => value === book.status}
          onSelect={(status) => setBookStatus(book.id, status)}
        />
        {book.doneAt && (
          <Choice<null>
            label="Terminei em"
            options={[]}
            isSelected={() => false}
            onSelect={() => undefined}
          >
            <Chip
              onPress={() =>
                pickDay(dayOf(Date.parse(book.doneAt!)), (day) =>
                  update({
                    doneAt: new Date(momentOf(day, NOON)).toISOString(),
                  }),
                )
              }
            >
              {formatDay(dayOf(Date.parse(book.doneAt)), today)}
            </Chip>
          </Choice>
        )}
      </Card>
      <Card content="fields">
        <Field label="Título">
          <DraftInput
            required
            maxLength={200}
            value={book.title}
            onSave={(title) => update({ title })}
          />
        </Field>
        <Field label="Autor">
          <DraftInput
            maxLength={200}
            value={book.author}
            onSave={(author) => update({ author: author.trim() })}
          />
        </Field>
        <PagesField
          pages={book.pages}
          onChange={(pages) => update({ pages })}
        />
      </Card>
      <Card>
        <Text medium>Arquivo</Text>
        <Text variant="small" tone="mutedForeground">
          {book.file
            ? `EPUB de ${formatBytes(book.file.size)} guardado no servidor.`
            : 'Sem arquivo. Envie o EPUB para ter a capa.'}
        </Text>
        <SendBookButton
          id={book.id}
          variant="secondary"
          label={book.file ? 'Trocar arquivo' : 'Enviar arquivo'}
        />
      </Card>
      <RemoveButton
        title="Apagar este livro?"
        description="O progresso e o arquivo no servidor também são apagados."
        onRemove={() => {
          router.back();
          removeBook(book.id);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  names: { flex: 1, gap: 4 },
});
