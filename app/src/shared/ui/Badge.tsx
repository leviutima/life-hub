import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { radius, useTheme } from './theme';

interface Props {
  children: string;
  variant?: 'solid' | 'outline';
}

export function Badge({ children, variant = 'solid' }: Props) {
  const theme = useTheme();
  const solid = variant === 'solid';
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: solid ? theme.subtleHover : 'transparent',
          borderColor: solid ? 'transparent' : theme.border,
        },
      ]}
    >
      <Text variant="small" tone={solid ? 'foreground' : 'mutedForeground'}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 6 },
});
