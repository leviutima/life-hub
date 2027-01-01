import { useConversation } from '@/entities/conversation';
import { IconButton, MicIcon } from '@/shared/ui';
import { talk } from '../api/talk';

export function MicButton() {
  const { sending } = useConversation();
  return (
    <IconButton
      icon={MicIcon}
      label="Falar com o Argos"
      filled
      disabled={sending !== null}
      onPress={() => void talk.tap()}
    />
  );
}
