import { useRouter } from 'expo-router';
import { useState } from 'react';
import { addBook } from '@/entities/book';
import { parseAmount } from '@/shared/lib';
import { createId } from '@/shared/records';
import { Button, Field, FloatingButton, Input, Sheet, Text } from '@/shared/ui';
import { SendBookButton } from './SendBookButton';

export function AddBook() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <FloatingButton label="Adicionar livro" onPress={() => setOpen(true)} />
      <Sheet open={open} label="Adicionar livro" onClose={close}>
        {open && <AddBookForm onDone={close} />}
      </Sheet>
    </>
  );
}

function AddBookForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [id] = useState(createId);
  const [byHand, setByHand] = useState(false);
  const show = (book: string) => {
    onDone();
    router.push({ pathname: '/book/[id]', params: { id: book } });
  };
  return (
    <>
      <Text variant="heading" accessibilityRole="header">
        Adicionar livro
      </Text>
      {byHand ? (
        <ByHandForm onAdded={show} />
      ) : (
        <>
          <Text tone="mutedForeground">
            Do arquivo EPUB, pego o título, o autor e a capa.
          </Text>
          <SendBookButton
            id={id}
            label="Escolher arquivo"
            onSent={() => show(id)}
          />
          <Button variant="ghost" onPress={() => setByHand(true)}>
            É um livro de papel
          </Button>
        </>
      )}
    </>
  );
}

function ByHandForm({ onAdded }: { onAdded: (id: string) => void }) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const amount = parseAmount(pages);
  const wrong = pages.trim() !== '' && !isPages(amount);
  return (
    <>
      <Field label="Título">
        <Input
          autoFocus
          value={title}
          maxLength={200}
          onChangeText={setTitle}
        />
      </Field>
      <Field label="Autor">
        <Input value={author} maxLength={200} onChangeText={setAuthor} />
      </Field>
      <Field
        label="Páginas"
        hint="Opcional. Com elas, você marca a página em que parou."
        error={wrong ? 'Escreva só o número de páginas.' : undefined}
      >
        <Input
          value={pages}
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={setPages}
        />
      </Field>
      <Button
        disabled={title.trim() === '' || wrong}
        onPress={() =>
          onAdded(addBook({ title, author: author.trim(), pages: amount }))
        }
      >
        Adicionar
      </Button>
    </>
  );
}

const isPages = (value: number | null): boolean =>
  value !== null && Number.isInteger(value) && value >= 1 && value <= 100_000;
