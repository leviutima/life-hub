import { StyleSheet, View } from 'react-native';
import { Button, radius, SendIcon, useTheme } from '@/shared/ui';
import { talk, useTalk } from '../api/talk';
import { isRecording } from '../model/talk-store';
import { RecordingLight } from './RecordingLight';
import { RecordingTime } from './RecordingTime';
import { Waves } from './Waves';

export function TalkBar() {
  const theme = useTheme();
  const recording = isRecording(useTalk().step);
  return (
    <View style={styles.bar}>
      {recording && (
        <View style={[styles.recording, { backgroundColor: theme.card }]}>
          <RecordingLight />
          <RecordingTime />
          <Waves />
        </View>
      )}
      <View style={styles.buttons}>
        <Button
          variant="secondary"
          style={styles.button}
          onPress={() => void talk.cancel()}
        >
          Cancelar
        </Button>
        {recording && (
          <Button
            icon={SendIcon}
            style={styles.button}
            onPress={() => void talk.tap()}
          >
            Enviar
          </Button>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { gap: 10 },
  recording: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
  },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { flex: 1 },
});
