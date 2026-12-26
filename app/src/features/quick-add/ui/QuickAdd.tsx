import { useRef, useState, type ComponentRef, type RefObject } from 'react';
import { Pressable, StyleSheet, View, type TextInput } from 'react-native';
import {
  Button,
  Chip,
  Choice,
  Input,
  PlusIcon,
  Sheet,
  Text,
  useTheme,
} from '@/shared/ui';
import { useQuickAdd, type EntryKind } from '../model/use-quick-add';

const kinds: { value: EntryKind; label: string; example: string }[] = [
  { value: 'task', label: 'Tarefa', example: 'Pagar internet amanhã 9h #casa' },
  { value: 'habit', label: 'Hábito', example: 'Beber água todo dia 8h' },
  { value: 'goal', label: 'Meta', example: 'Ler 12 livros até 31/12' },
];

interface Props {
  initialKind: EntryKind;
  forToday: boolean;
  bottom: number;
}

export function QuickAdd({ initialKind, forToday, bottom }: Props) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Adicionar"
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.button,
          {
            bottom,
            backgroundColor: theme.foreground,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <PlusIcon color={theme.background} size={26} />
      </Pressable>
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
            forToday={forToday}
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
  forToday,
  onDone,
}: {
  input: RefObject<ComponentRef<typeof TextInput> | null>;
  initialKind: EntryKind;
  forToday: boolean;
  onDone: () => void;
}) {
  const entry = useQuickAdd(initialKind, forToday, onDone);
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
  button: {
    position: 'absolute',
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  notes: {
    minHeight: 40,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
});
