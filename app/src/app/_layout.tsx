import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { conversation } from '@/entities/conversation';
import { useUpdateChecks } from '@/features/app-update';
import { useReminders } from '@/features/reminders';
import { queryClient } from '@/shared/api';
import { records, useRecordsOf, useRecordsState } from '@/shared/records';
import { session, useSession } from '@/shared/session';
import { Alert, Button, Screen, useTheme } from '@/shared/ui';

void SplashScreen.preventAutoHideAsync();
void session.restore();

export default function RootLayout() {
  const { status, subject } = useSession();
  const { owner, storageFailed } = useRecordsState();
  const { background } = useTheme();
  useRecordsOf(subject);
  useReminders();
  useUpdateChecks();

  const broken = subject !== null && owner === null && storageFailed;
  const ready =
    status === 'signed-out' || (subject !== null && owner === subject);

  useEffect(() => {
    if (ready || broken) {
      SplashScreen.hide();
    }
    if (status === 'signed-out') {
      queryClient.clear();
      conversation.reset();
    }
  }, [ready, broken, status]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(background);
  }, [background]);

  if (broken) {
    return (
      <Screen title="Life Hub">
        <Alert tone="error" title="Não consegui abrir os seus dados">
          Eles continuam no celular. Veja se há espaço livre e tente de novo.
        </Alert>
        <Button onPress={() => void records.open(subject)}>
          Tentar de novo
        </Button>
      </Screen>
    );
  }
  if (!ready) {
    return null;
  }
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: background },
        }}
      >
        <Stack.Protected guard={status === 'signed-in'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task/[id]" />
          <Stack.Screen name="goal/[id]" />
          <Stack.Screen name="habit/[id]" />
          <Stack.Screen name="habits" />
          <Stack.Screen name="routine" />
          <Stack.Screen name="impulses" />
          <Stack.Screen name="impulse/[id]" />
          <Stack.Screen name="urge/index" />
          <Stack.Screen name="urge/[id]" />
          <Stack.Screen name="computer" />
          <Stack.Screen name="server" />
          <Stack.Screen name="tasks" />
          <Stack.Screen name="goals" />
          <Stack.Screen name="books" />
          <Stack.Screen name="reader" />
          <Stack.Screen name="book/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signed-out'}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}
