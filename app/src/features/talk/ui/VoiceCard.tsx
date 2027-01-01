import { useState } from 'react';
import { assistantAvailable } from '@/shared/api';
import { useSession } from '@/shared/session';
import { Card, SwitchRow } from '@/shared/ui';
import { isMuted, setMuted } from '../api/talk';

export function VoiceCard() {
  const { canControlPower } = useSession();
  const [aloud, setAloud] = useState(() => !isMuted());
  if (!assistantAvailable || !canControlPower) {
    return null;
  }
  return (
    <Card>
      <SwitchRow
        label="Argos responde em voz alta"
        hint="Quando você fala com ele. Se você escrever, a resposta vem só por escrito."
        value={aloud}
        onChange={(value) => {
          setAloud(value);
          setMuted(!value);
        }}
      />
    </Card>
  );
}
