import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { useTheme } from '@/shared/ui';

const HALF_BLINK_MS = 550;

export function RecordingLight() {
  const theme = useTheme();
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let active = true;
    const fade = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: HALF_BLINK_MS,
        useNativeDriver: true,
      });
    const blink = Animated.loop(Animated.sequence([fade(0.25), fade(1)]));
    void AccessibilityInfo.isReduceMotionEnabled().then((calm) => {
      if (!calm && active) {
        blink.start();
      }
    });
    return () => {
      active = false;
      blink.stop();
    };
  }, [opacity]);
  return (
    <Animated.View
      style={[styles.light, { backgroundColor: theme.recording, opacity }]}
    />
  );
}

const styles = StyleSheet.create({
  light: { width: 10, height: 10, borderRadius: 5 },
});
