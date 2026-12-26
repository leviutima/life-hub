import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Input, type InputProps } from './Input';

interface Props extends Omit<InputProps, 'value' | 'onChangeText'> {
  value: string;
  onSave: (text: string) => void;
  required?: boolean;
}

export function DraftInput({
  value,
  onSave,
  required,
  multiline,
  style,
  ...props
}: Props) {
  const [text, setText] = useState(value);
  return (
    <Input
      value={text}
      multiline={multiline}
      onChangeText={(next) => {
        setText(next);
        if (!required || next.trim() !== '') {
          onSave(next);
        }
      }}
      style={[multiline && styles.multiline, style]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  multiline: { textAlignVertical: 'top', paddingTop: 12, paddingBottom: 12 },
});
