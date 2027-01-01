import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { assistantAvailable } from '@/shared/api';
import { synchronizer } from '@/shared/records';
import { useSession } from '@/shared/session';
import { Sheet, useTheme } from '@/shared/ui';
import { AssistantView } from './AssistantView';
import { DotSphere } from './DotSphere';

const HIGHEST = 620;
const SHARE_OF_SCREEN = 0.74;

export function AssistantButton({ bottom }: { bottom: number }) {
  const theme = useTheme();
  const { height } = useWindowDimensions();
  const { canControlPower } = useSession();
  const [open, setOpen] = useState(false);
  if (!assistantAvailable || !canControlPower) {
    return null;
  }
  const close = () => setOpen(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir o Argos"
        onPress={() => {
          void synchronizer.sync();
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.button,
          {
            bottom,
            backgroundColor: theme.card,
            borderColor: theme.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <DotSphere color={theme.foreground} size={44} />
      </Pressable>
      <Sheet open={open} label="Argos" onClose={close}>
        {open && (
          <View
            style={[
              styles.content,
              { height: Math.min(HIGHEST, height * SHARE_OF_SCREEN) },
            ]}
          >
            <AssistantView onClose={close} />
          </View>
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    left: 16,
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  content: { flexShrink: 1 },
});
