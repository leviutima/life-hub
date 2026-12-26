import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { config } from '../config';
import { Gatehouse } from './gatehouse';
import { SessionStore, type SessionState } from './session-store';

const SESSION_KEY = 'session';
const VERIFIER_BYTES = 32;

export const gatehouse = new Gatehouse({
  issuer: config.issuer,
  clientId: config.clientId,
  redirectUri: config.redirectUri,
  fetch: (url, init) => fetch(url, init),
  createVerifier: () =>
    Array.from(Crypto.getRandomBytes(VERIFIER_BYTES), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join(''),
  challengeOf: async (verifier) => {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      verifier,
      { encoding: Crypto.CryptoEncoding.BASE64 },
    );
    return digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
});

export const session = new SessionStore(
  gatehouse,
  {
    load: () => SecureStore.getItemAsync(SESSION_KEY),
    save: (value) => SecureStore.setItemAsync(SESSION_KEY, value),
    clear: () => SecureStore.deleteItemAsync(SESSION_KEY),
  },
  config.powerRole,
);

export function useSession(): SessionState {
  return useSyncExternalStore(session.subscribe, session.snapshot);
}
