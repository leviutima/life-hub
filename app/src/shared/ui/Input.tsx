import { useState, type ComponentProps } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useField } from './Field';
import { EyeIcon } from './icons';
import { radius, useTheme } from './theme';

export type InputProps = ComponentProps<typeof TextInput>;

export function Input({ style, editable = true, ...props }: InputProps) {
  const theme = useTheme();
  const field = useField();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      accessibilityLabel={field?.label}
      accessibilityHint={field?.error}
      editable={editable}
      placeholderTextColor={theme.mutedForeground}
      selectionColor={theme.disabled}
      cursorColor={theme.foreground}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={[
        styles.input,
        {
          color: editable ? theme.foreground : theme.disabled,
          backgroundColor: editable ? theme.background : theme.subtle,
          borderColor:
            focused || field?.error ? theme.foreground : theme.border,
        },
        style,
      ]}
      {...props}
    />
  );
}

export function PasswordInput(props: InputProps) {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  return (
    <View>
      <Input
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.password}
        {...props}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? 'Esconder a senha' : 'Mostrar a senha'}
        onPress={() => setVisible(!visible)}
        style={styles.eye}
      >
        <EyeIcon color={theme.mutedForeground} off={visible} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: radius.sm,
    fontFamily: 'Inter',
    fontSize: 16,
  },
  password: { paddingRight: 48 },
  eye: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
