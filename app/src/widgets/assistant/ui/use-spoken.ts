import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const WORD_MS = 55;

export function useSpoken(text: string, turn: number) {
  const [seen, setSeen] = useState(turn);
  const [shown, setShown] = useState(Infinity);
  const words = text.split(' ');
  const total = words.length;
  if (seen !== turn) {
    setSeen(turn);
    setShown(1);
  }

  const speaking = shown < total;
  useEffect(() => {
    if (!speaking) {
      return;
    }
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((calm) => {
      if (calm && active) {
        setShown(Infinity);
      }
    });
    const timer = setInterval(() => setShown((count) => count + 1), WORD_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [speaking, turn]);

  return {
    speaking,
    spoken: speaking ? words.slice(0, shown).join(' ') : text,
  };
}
