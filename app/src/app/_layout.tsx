import { QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { queryClient } from '@/shared/api';
import { session, useSession } from '@/shared/session';
import { useTheme } from '@/shared/ui';

void SplashScreen.preventAutoHideAsync();
void session.restore();

export default function RootLayout() {
  const { status } = useSession();
  const { background } = useTheme();

  useEffect(() => {
    if (status !== 'loading') {
      SplashScreen.hide();
    }
    if (status === 'signed-out') {
      queryClient.clear();
    }
  }, [status]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(background);
  }, [background]);

  if (status === 'loading') {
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
          <Stack.Screen name="(home)" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signed-out'}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}
