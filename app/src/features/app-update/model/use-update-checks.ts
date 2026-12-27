import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState } from 'react-native';

const CHECK_EVERY_MS = 15 * 60_000;

export async function fetchUpdate(): Promise<void> {
  if (!Updates.isEnabled) {
    return;
  }
  if ((await Updates.checkForUpdateAsync()).isAvailable) {
    await Updates.fetchUpdateAsync();
  }
}

export function useUpdateChecks(): void {
  useEffect(() => {
    let checkedAt = Date.now();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && Date.now() - checkedAt > CHECK_EVERY_MS) {
        checkedAt = Date.now();
        fetchUpdate().catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, []);
}
