import * as SecureStore from 'expo-secure-store';

const KEY = 'reader-address';

export const lastAddress = (): string => SecureStore.getItem(KEY) ?? '';

export const rememberAddress = (address: string): void =>
  SecureStore.setItem(KEY, address);
