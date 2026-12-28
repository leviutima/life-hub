import type { Challenge } from '@/entities/impulse/model/challenge';

export interface ChallengeText {
  title: string;
  detail: string;
}

export function describeChallenge({
  kind,
  target,
  current,
  state,
}: Challenge): ChallengeText {
  if (kind === 'wins') {
    return {
      title: `Vencer ${target} vontades`,
      detail:
        state === 'done' ? 'Cumprido.' : `${current} de ${target} até agora.`,
    };
  }
  const title =
    target === 0
      ? 'Uma semana sem recaída'
      : `No máximo ${target} ${target === 1 ? 'recaída' : 'recaídas'}`;
  if (state === 'missed') {
    return {
      title,
      detail: 'Não deu desta vez. Na segunda começa outro, do seu tamanho.',
    };
  }
  if (state === 'done') {
    return { title, detail: 'Cumprido.' };
  }
  return {
    title,
    detail:
      current === 0
        ? 'Nenhuma até agora.'
        : `${current} de ${target}. Ainda está valendo.`,
  };
}
