import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from './theme';

export function Rows({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return Children.toArray(children).map((row, index) => (
    <View
      key={isValidElement(row) ? row.key : index}
      style={index > 0 && [styles.line, { borderTopColor: theme.border }]}
    >
      {row}
    </View>
  ));
}

const styles = StyleSheet.create({
  line: { borderTopWidth: StyleSheet.hairlineWidth },
});
