import { useState } from 'react';
import { parseAmount } from '@/shared/lib';
import { Field, Input } from '@/shared/ui';

interface Props {
  pages: number | null;
  onChange: (pages: number | null) => void;
}

export function PagesField({ pages, onChange }: Props) {
  const [text, setText] = useState(pages === null ? '' : String(pages));
  return (
    <Field label="Páginas" hint="Com elas, você marca a página em que parou.">
      <Input
        value={text}
        keyboardType="number-pad"
        maxLength={6}
        onChangeText={(next) => {
          setText(next);
          const value = parseAmount(next);
          if (next.trim() === '') {
            onChange(null);
          } else if (
            value !== null &&
            Number.isInteger(value) &&
            value >= 1 &&
            value <= 100_000
          ) {
            onChange(value);
          }
        }}
      />
    </Field>
  );
}
