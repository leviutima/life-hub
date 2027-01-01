import { StyleSheet, View } from 'react-native';
import {
  mentionsBooks,
  suggestMeasure,
  type GoalData,
  type NumberMeasure,
} from '@/entities/goal';
import {
  Button,
  Choice,
  DraftInput,
  Field,
  NumberInput,
  SwitchRow,
} from '@/shared/ui';

type Measure = GoalData['measure'];

const kinds: { value: Measure['kind']; label: string }[] = [
  { value: 'tasks', label: 'Pelas tarefas' },
  { value: 'number', label: 'Por um número' },
];

interface Props {
  title: string;
  measure: Measure;
  onChange: (measure: Measure) => void;
}

export function MeasureFields({ title, measure, onChange }: Props) {
  return (
    <>
      <Choice
        label="Como medir"
        options={kinds}
        isSelected={(value) => value === measure.kind}
        onSelect={(kind) => {
          if (kind !== measure.kind) {
            onChange(kind === 'tasks' ? { kind } : suggestMeasure(title));
          }
        }}
      />
      {measure.kind === 'number' && (
        <NumberFields title={title} measure={measure} onChange={onChange} />
      )}
    </>
  );
}

function NumberFields({
  title,
  measure,
  onChange,
}: {
  title: string;
  measure: NumberMeasure;
  onChange: (measure: Measure) => void;
}) {
  const change = (changes: Partial<NumberMeasure>) =>
    onChange({ ...measure, ...changes });
  const add = (amount: number) =>
    change({ current: Math.round((measure.current + amount) * 100) / 100 });
  return (
    <>
      <View style={styles.row}>
        <View style={styles.grow}>
          <Field label="Já tenho">
            <NumberInput
              value={measure.current}
              onChange={(current) => change({ current })}
            />
          </Field>
        </View>
        <View style={styles.grow}>
          <Field label="Quero chegar a">
            <NumberInput
              positive
              value={measure.target}
              onChange={(target) => change({ target })}
            />
          </Field>
        </View>
      </View>
      <View style={styles.row}>
        <Button
          variant="secondary"
          accessibilityLabel="Tirar 1"
          style={styles.grow}
          onPress={() => add(-1)}
        >
          − 1
        </Button>
        <Button
          variant="secondary"
          accessibilityLabel="Somar 1"
          style={styles.grow}
          onPress={() => add(1)}
        >
          + 1
        </Button>
      </View>
      <Field label="Unidade" hint="Livros, km, reais">
        <DraftInput
          maxLength={40}
          value={measure.unit}
          onSave={(unit) => change({ unit: unit.trim() })}
        />
      </Field>
      <SwitchRow
        label="Contar as tarefas ligadas"
        hint="Cada tarefa concluída soma 1."
        value={measure.countTasks}
        onChange={(countTasks) => change({ countTasks })}
      />
      {(measure.countBooks || mentionsBooks(`${title} ${measure.unit}`)) && (
        <SwitchRow
          label="Contar os livros lidos"
          hint="Cada livro terminado desde a criação da meta soma 1."
          value={measure.countBooks}
          onChange={(countBooks) => change({ countBooks })}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  grow: { flex: 1 },
});
