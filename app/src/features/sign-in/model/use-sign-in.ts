import { useState } from 'react';
import {
  gatehouse,
  session,
  type PendingSignIn,
  type SignInResult,
} from '@/shared/session';
import { signInErrorMessage } from './sign-in-message';

export function useSignIn(initialUsername: string) {
  const [username, setUsername] = useState(initialUsername);
  const [pending, setPending] = useState<PendingSignIn | null>(null);
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const run = async (attempt: () => Promise<SignInResult>) => {
    setSubmitting(true);
    setError(undefined);
    try {
      await accept(await attempt());
    } catch (failure) {
      setError(signInErrorMessage(failure));
    } finally {
      setSubmitting(false);
    }
  };

  const accept = async (result: SignInResult) => {
    switch (result.kind) {
      case 'signed-in':
        await session.open(username.trim(), result.tokens);
        return;
      case 'code-required':
        setPending(result.pending);
        setError(result.wrongCode ? 'Código incorreto.' : undefined);
        return;
      case 'denied':
        setPending(null);
        setError('Usuário ou senha incorretos.');
        return;
      case 'expired':
        setPending(null);
        setError('O tempo para entrar acabou. Comece de novo.');
        return;
      case 'browser-required':
        setPending(null);
        setError(
          'Falta terminar o cadastro desta conta. Entre uma vez no Gatehouse pelo navegador.',
        );
    }
  };

  return {
    username,
    setUsername,
    codeRequired: pending !== null,
    error,
    submitting,
    submitPassword: (password: string) =>
      run(() => gatehouse.signIn(username.trim(), password)),
    submitCode: (code: string) =>
      pending && run(() => gatehouse.confirmCode(pending, code.trim())),
    startOver: () => {
      setPending(null);
      setError(undefined);
    },
  };
}
