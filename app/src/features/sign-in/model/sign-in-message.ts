import { ApiError, UnreachableError } from '@/shared/api/http';

export function signInErrorMessage(error: unknown): string {
  if (error instanceof UnreachableError) {
    return 'Não consegui falar com o Gatehouse. Confira se o Tailscale está ligado no celular.';
  }
  if (error instanceof ApiError && error.status === 429) {
    return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
  }
  if (error instanceof ApiError && error.status < 500) {
    return `O Gatehouse não aceitou este aplicativo (${error.code}).`;
  }
  return 'Algo deu errado ao entrar. Tente de novo.';
}
