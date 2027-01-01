import { StyleSheet, View } from 'react-native';
import { Text } from '@/shared/ui';
import { useTalk } from '../api/talk';
import type { TalkState } from '../model/talk-store';

const WORDS: Partial<
  Record<TalkState['step'], [title: string, detail: string]>
> = {
  opening: ['Abrindo o microfone…', 'Espere um instante para falar.'],
  listening: ['Estou ouvindo', 'Quando você parar de falar, eu envio.'],
  pausing: ['Enviando…', 'Se quiser continuar, é só falar.'],
  understanding: ['Áudio enviado', 'Entendendo o que você disse…'],
};

export function TalkStatus() {
  const words = WORDS[useTalk().step];
  if (!words) {
    return null;
  }
  const [title, detail] = words;
  return (
    <View style={styles.status}>
      <Text style={[styles.title, styles.center]}>{title}</Text>
      <Text tone="mutedForeground" style={styles.center}>
        {detail}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: { gap: 6 },
  title: { fontSize: 21, lineHeight: 28, fontWeight: '500' },
  center: { textAlign: 'center' },
});
