import { UnreachableError } from '../api/http';
import { Alert } from './Alert';

export function ConnectionAlert({ error }: { error: Error }) {
  return error instanceof UnreachableError ? (
    <Alert tone="error" title="Sem conexão com o servidor">
      Confira se o Tailscale está ligado no celular. Continuo tentando.
    </Alert>
  ) : (
    <Alert tone="error" title="O servidor respondeu com erro">
      Continuo tentando. Se não voltar, veja o painel do notebook.
    </Alert>
  );
}
