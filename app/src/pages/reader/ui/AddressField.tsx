import { Field, Input } from '@/shared/ui';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function AddressField({ value, onChange, onSubmit }: Props) {
  return (
    <Field label="Endereço do leitor">
      <Input
        value={value}
        placeholder="192.168.0.50"
        keyboardType="numeric"
        maxLength={40}
        returnKeyType="done"
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
      />
    </Field>
  );
}
