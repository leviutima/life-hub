import { nativeApplicationVersion } from 'expo-application';
import { createdAt } from 'expo-updates';
import { useState } from 'react';
import { dayOf, formatDay, timeOf, useToday } from '@/shared/lib';
import { Button, Card, Text } from '@/shared/ui';
import { useAppUpdate } from '../model/use-app-update';
import { fetchUpdate } from '../model/use-update-checks';

type Search = 'idle' | 'searching' | 'done' | 'failed';

const ANSWERS: Record<Search, string | null> = {
  idle: null,
  searching: 'Procurando',
  done: 'Você já tem a versão mais nova.',
  failed: 'Não consegui falar com o servidor.',
};

export function VersionCard() {
  const today = useToday();
  const [search, setSearch] = useState<Search>('idle');
  const { release, readyToReload, lookForRelease } = useAppUpdate();
  if (release || readyToReload) {
    return null;
  }

  const look = async () => {
    setSearch('searching');
    try {
      await Promise.all([
        fetchUpdate(),
        lookForRelease({ throwOnError: true }),
      ]);
      setSearch('done');
    } catch {
      setSearch('failed');
    }
  };
  const updated =
    createdAt &&
    `Atualizado: ${formatDay(dayOf(createdAt), today)}, ${timeOf(createdAt)}`;

  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        {`Versão ${nativeApplicationVersion}`}
      </Text>
      {updated && <Text tone="mutedForeground">{updated}</Text>}
      {ANSWERS[search] && (
        <Text tone="mutedForeground" accessibilityLiveRegion="polite">
          {ANSWERS[search]}
        </Text>
      )}
      <Button
        variant="secondary"
        loading={search === 'searching'}
        onPress={() => void look()}
      >
        Procurar atualização
      </Button>
    </Card>
  );
}
