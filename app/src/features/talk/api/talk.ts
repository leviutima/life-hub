import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import { conversation } from '@/entities/conversation';
import { ApiError, assistant, UnreachableError } from '@/shared/api';
import { TalkStore, type TalkProblem } from '../model/talk-store';
import { microphone } from './microphone';

const MUTED_KEY = 'muted';
const heardSchema = z.object({ text: z.string().min(1) });

const problemOf = (error: unknown): TalkProblem =>
  error instanceof UnreachableError
    ? 'offline'
    : error instanceof ApiError && error.code === 'nothing_heard'
      ? 'nothing'
      : 'off';

export const talk = new TalkStore(
  microphone,
  {
    hear: async (audio) =>
      (
        await assistant.upload(
          '/v1/voice/hear',
          audio,
          'audio/mp4',
          heardSchema,
        )
      ).text,
    speak: (text) => assistant.download('/v1/voice/speak', { text }),
  },
  (text) => void conversation.say(text, true),
  problemOf,
);

export const useTalk = () =>
  useSyncExternalStore(talk.subscribe, talk.snapshot);

export const useTalkLevel = () =>
  useSyncExternalStore(talk.subscribeLevel, talk.levelSnapshot);

export const isMuted = (): boolean => SecureStore.getItem(MUTED_KEY) === 'yes';

export function setMuted(muted: boolean): void {
  SecureStore.setItem(MUTED_KEY, muted ? 'yes' : 'no');
  if (muted) {
    void talk.cancel();
  }
}
