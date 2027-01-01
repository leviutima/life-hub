import { ScrollView, StyleSheet, View } from 'react-native';
import { conversation } from '@/entities/conversation';
import { AnswerActions } from '@/features/answer';
import { AskBar } from '@/features/ask';
import { MicButton, TalkAlert, TalkBar, TalkStatus } from '@/features/talk';
import {
  Alert,
  Button,
  CloseIcon,
  IconButton,
  Text,
  toneOf,
  useTheme,
} from '@/shared/ui';
import { ItemList } from './ItemList';
import { LiveSphere } from './LiveSphere';
import { useAssistant } from './use-assistant';

const SUGGESTIONS = [
  'O que falta hoje?',
  'Como está meu dia?',
  'Está tudo no ar?',
];

const ABOUT_THE_NOTICE = ['Por que você me avisou?', 'Isso é normal'];

export function AssistantView({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const argos = useAssistant();
  const { answer, notice, failure } = argos;
  const tone = argos.recording
    ? theme.recording
    : toneOf(theme, (answer ?? notice)?.card.service);
  return (
    <View style={styles.page}>
      <View style={styles.top}>
        <Text variant="heading" accessibilityRole="header">
          Argos
        </Text>
        <View style={styles.state} accessibilityLiveRegion="polite">
          <View style={[styles.light, { backgroundColor: tone }]} />
          <Text tone="mutedForeground">{argos.state}</Text>
        </View>
        <IconButton icon={CloseIcon} label="Fechar" onPress={onClose} />
      </View>
      <LiveSphere mode={argos.mode} tone={tone} style={styles.sphere} />
      <ScrollView
        key={
          argos.hearing
            ? 'hearing'
            : argos.thinking
              ? 'thinking'
              : (answer?.id ?? 'empty')
        }
        keyboardShouldPersistTaps="handled"
        style={styles.words}
        contentContainerStyle={styles.wordsContent}
      >
        {argos.hearing && <TalkStatus />}
        {!argos.hearing && !argos.quiet && (
          <Text tone="mutedForeground" style={styles.center}>
            {argos.bySpeech ? `Você disse: ${argos.request}` : argos.request}
          </Text>
        )}
        {argos.sending && (
          <Text style={[styles.reply, styles.center]}>
            Pensando na resposta…
          </Text>
        )}
        {argos.quiet && argos.loaded && (
          <Text style={[styles.reply, styles.center]}>
            {notice?.text ?? 'O que vamos resolver?'}
          </Text>
        )}
        {answer && (
          <>
            <Text
              accessibilityLabel={argos.reply}
              accessibilityLiveRegion="polite"
              style={[styles.reply, styles.center]}
            >
              {argos.spoken}
            </Text>
            {!argos.speaking && answer.card.items.length > 0 && (
              <ItemList items={answer.card.items} />
            )}
          </>
        )}
      </ScrollView>
      <View style={styles.bottom}>
        {!failure && <TalkAlert />}
        {failure && (
          <>
            <Alert
              tone="error"
              title={
                failure.offline
                  ? 'Sem conexão com o Argos'
                  : 'O Argos respondeu com erro'
              }
            >
              {failure.offline
                ? 'Confira se o Tailscale está ligado no celular.'
                : 'Tente de novo daqui a pouco.'}
            </Alert>
            <Button
              variant="secondary"
              onPress={() => void conversation.retry()}
            >
              Tentar de novo
            </Button>
          </>
        )}
        {answer && !argos.speaking && !failure && (
          <AnswerActions message={answer} />
        )}
        {argos.suggesting && (
          <View style={styles.suggestions}>
            {(notice ? ABOUT_THE_NOTICE : SUGGESTIONS).map((text) => (
              <Button
                key={text}
                variant="secondary"
                style={styles.suggestion}
                onPress={() => void conversation.say(text)}
              >
                {text}
              </Button>
            ))}
          </View>
        )}
        {argos.hearing ? <TalkBar /> : <AskBar whenEmpty={<MicButton />} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: -8,
    marginRight: -12,
  },
  state: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  light: { width: 8, height: 8, borderRadius: 4 },
  sphere: { flex: 1, minHeight: 80 },
  words: { flexGrow: 0, flexShrink: 1, maxHeight: '52%' },
  wordsContent: { paddingVertical: 12, gap: 8 },
  center: { textAlign: 'center' },
  reply: { fontSize: 19, lineHeight: 26, fontWeight: '500' },
  bottom: { gap: 10 },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggestion: { flexGrow: 1 },
});
