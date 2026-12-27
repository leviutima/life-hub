import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SignInForm } from '@/features/sign-in';
import { useSession } from '@/shared/session';
import { Alert, Card, Text, useTheme } from '@/shared/ui';

export function SignInPage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { username, ended } = useSession();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.page, { backgroundColor: theme.background }]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View>
          <Text variant="title" accessibilityRole="header">
            Life Hub
          </Text>
          <Text tone="mutedForeground">Entre com a sua conta do Gatehouse</Text>
        </View>
        {ended && (
          <Alert title="Sua sessão terminou">
            Entre de novo para continuar.
          </Alert>
        )}
        <Card>
          <SignInForm initialUsername={username} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 20,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
});
