import { useRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';
import { addImpulse } from '@/entities/impulse';
import { Button, Field, Input, Sheet } from '@/shared/ui';

const FOCUS_DELAY_MS = 60;

interface Props {
  primary: boolean;
  onAdd: (id: string) => void;
}

export function AddImpulse({ primary, onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const ready = title.trim() !== '';
  const close = () => {
    setOpen(false);
    setTitle('');
  };
  const submit = () => {
    if (ready) {
      const id = addImpulse(title);
      close();
      onAdd(id);
    }
  };
  return (
    <>
      <Button
        variant={primary ? 'primary' : 'secondary'}
        onPress={() => setOpen(true)}
      >
        Novo impulso
      </Button>
      <Sheet
        open={open}
        label="Novo impulso"
        onClose={close}
        onShow={() => setTimeout(() => input.current?.focus(), FOCUS_DELAY_MS)}
      >
        <Field label="Nome">
          <Input
            ref={input}
            value={title}
            onChangeText={setTitle}
            maxLength={200}
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        </Field>
        <Button disabled={!ready} onPress={submit}>
          Continuar
        </Button>
      </Sheet>
    </>
  );
}
