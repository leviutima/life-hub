import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';
import type { Day } from '@/shared/lib';
import {
  Button,
  Chip,
  Choice,
  FloatingButton,
  Input,
  Sheet,
  Text,
} from '@/shared/ui';
import { useQuickAdd, type EntryKind } from '../model/use-quick-add';

const kinds: { value: EntryKind; label: string; example: string }[] = [
  { value: 'task', label: 'Tarefa', example: 'Pagar internet amanhã 9h #casa' },
  { value: 'habit', label: 'Hábito', example: 'Beber água todo dia 8h' },
  { value: 'goal', label: 'Meta', example: 'Ler 12 livros até 31/12' },
];

interface Props {
  initialKind: EntryKind;
  day?: Day | null;
}

export function QuickAdd({ initialKind, day = null }: Props) {
  const [open, setOpen] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const close = () => setOpen(false);
  return (
    <>
      <FloatingButton label="Adicionar" onPress={() => setOpen(true)} />
      <Sheet
        open={open}
        label="Adicionar"
        onClose={close}
        onShow={() => setTimeout(() => input.current?.focus(), FOCUS_DELAY_MS)}
      >
        {open && (
          <QuickAddForm
            input={input}
            initialKind={initialKind}
            day={day}
            onDone={close}
          />
        )}
      </Sheet>
    </>
  );
}

function QuickAddForm({
  input,
  initialKind,
  day,
  onDone,
}: {
  input: RefObject<ComponentRef<typeof TextInput> | null>;
  initialKind: EntryKind;
  day: Day | null;
  onDone: () => void;
}) {
  const entry = useQuickAdd(initialKind, day, onDone);
  return (
    <>
      <Choice
        options={kinds}
        isSelected={(value) => value === entry.kind}
        onSelect={entry.setKind}
      />
      <Input
        ref={input}
        accessibilityLabel="O que você quer adicionar?"
        placeholder={kinds.find(({ value }) => value === entry.kind)?.example}
        value={entry.text}
        onChangeText={entry.setText}
        maxLength={200}
        returnKeyType="done"
        submitBehavior="submit"
        onSubmitEditing={entry.submit}
      />
      <View style={styles.notes} accessibilityLiveRegion="polite">
        {entry.notes.length === 0 ? (
          <Text variant="small" tone="mutedForeground">
            Escreva o dia e a hora na frase, se quiser.
          </Text>
        ) : (
          entry.notes.map(({ part, text, removable }) => (
            <Chip
              key={part}
              onRemove={removable ? () => entry.ignore(part) : undefined}
            >
              {text}
            </Chip>
          ))
        )}
      </View>
      <Button disabled={!entry.ready} onPress={entry.submit}>
        Adicionar
      </Button>
    </>
  );
}

const FOCUS_DELAY_MS = 60;

const styles = StyleSheet.create({
  notes: {
    minHeight: 40,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
});
