import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from './icons';
import { Text } from './Text';
import { useTheme } from './theme';

interface Props {
  title: string;
  subtitle?: string;
  loading?: boolean;
  back?: boolean;
  floating?: ReactNode;
  children: ReactNode;
}

export function Screen({
  title,
  subtitle,
  loading,
  back,
  floating,
  children,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const bottom = back ? insets.bottom : 0;
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[
        styles.screen,
        { backgroundColor: theme.background, paddingTop: insets.top },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingBottom:
              bottom + (floating || !back ? FLOATING_BUTTON_SPACE : 24),
          },
        ]}
      >
        <View style={styles.header}>
          {back && <BackButton />}
          <View style={styles.title}>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            {subtitle && <Text tone="mutedForeground">{subtitle}</Text>}
          </View>
        </View>
        {loading ? (
          <ActivityIndicator
            accessibilityLabel="Carregando"
            color={theme.mutedForeground}
            style={styles.loading}
          />
        ) : (
          children
        )}
      </ScrollView>
      {floating && (
        <View style={[styles.floating, { bottom: bottom + 20 }]}>
          {floating}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function BackButton() {
  const theme = useTheme();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voltar"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={styles.back}
    >
      <BackIcon color={theme.foreground} size={24} />
    </Pressable>
  );
}

const FLOATING_BUTTON_SPACE = 104;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 16, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { flex: 1 },
  back: {
    width: 48,
    height: 48,
    marginLeft: -14,
    marginTop: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: { marginTop: 48 },
  floating: { position: 'absolute', right: 16 },
});
