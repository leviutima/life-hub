import { useState } from 'react';
import { formatAmount, parseAmount } from '../lib/format';
import { Input } from './Input';

interface Props {
  value: number;
  onChange: (value: number) => void;
  positive?: boolean;
}

export function NumberInput({ value, onChange, positive }: Props) {
  const [draft, setDraft] = useState({ text: formatAmount(value), value });
  const text = draft.value === value ? draft.text : formatAmount(value);
  return (
    <Input
      value={text}
      keyboardType="numeric"
      maxLength={16}
      selectTextOnFocus
      onChangeText={(next) => {
        const parsed = parseAmount(next);
        const valid = parsed !== null && (!positive || parsed > 0);
        setDraft({ text: next, value: valid ? parsed : value });
        if (valid) {
          onChange(parsed);
        }
      }}
      onEndEditing={() => setDraft({ text: formatAmount(value), value })}
    />
  );
}
