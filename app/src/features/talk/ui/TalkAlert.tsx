import { Linking } from 'react-native';
import { Alert, Button } from '@/shared/ui';
import { useTalk } from '../api/talk';
import type { TalkProblem } from '../model/talk-store';

const PROBLEMS: Record<TalkProblem, [title: string, detail: string]> = {
  denied: ['Preciso do microfone', 'Toque de novo e permita o uso.'],
  blocked: [
    'O microfone está bloqueado',
    'Libere nas permissões do app para falar comigo.',
  ],
  nothing: ['Não ouvi nada', 'Toque no microfone e fale de novo.'],
  offline: [
    'Sem conexão com o servidor',
    'Confira se o Tailscale está ligado no celular.',
  ],
  off: ['A voz está fora do ar', 'Escreva o pedido por enquanto.'],
};

export function TalkAlert() {
  const { problem } = useTalk();
  if (!problem) {
    return null;
  }
  const [title, detail] = PROBLEMS[problem];
  return (
    <>
      <Alert tone="error" title={title}>
        {detail}
      </Alert>
      {problem === 'blocked' && (
        <Button variant="secondary" onPress={() => void Linking.openSettings()}>
          Abrir as permissões
        </Button>
      )}
    </>
  );
}
