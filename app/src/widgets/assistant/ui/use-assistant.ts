import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  conversation,
  noticeOf,
  useConversation,
} from '@/entities/conversation';
import {
  isHearing,
  isMuted,
  isRecording,
  talk,
  useTalk,
} from '@/features/talk';
import { queryClient } from '@/shared/api';
import { synchronizer } from '@/shared/records';
import type { SphereMode } from '../../../../modules/sphere';
import { useSpoken } from './use-spoken';

const FRESH_MS = 10 * 60_000;

const STATES: Record<SphereMode, string> = {
  idle: 'Pronto',
  listen: 'Ouvindo',
  think: 'Pensando',
  speak: 'Falando',
  wait: 'Esperando você',
};

export function useAssistant() {
  const talking = useTalk();
  const talked = useConversation();
  const { loaded, messages, turn, pending, sending, failure, heard, aloud } =
    talked;
  const { step, problem } = talking;
  const [openedAt, setOpenedAt] = useState(Date.now);

  useEffect(() => {
    void conversation.load();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setOpenedAt(Date.now());
        void conversation.load();
      } else if (state === 'background') {
        void talk.leave();
      }
    });
    return () => {
      subscription.remove();
      void talk.cancel();
      talk.dismiss();
    };
  }, []);

  useEffect(() => {
    if (sending !== null) {
      void talk.cancel();
      talk.dismiss();
    }
  }, [sending]);

  const latest = turn.answers.at(-1);
  const attempted = sending ?? (failure?.text || null);
  const fresh =
    latest !== undefined &&
    attempted === null &&
    (heard > 0 || pending !== null) &&
    Date.parse(latest.at) > openedAt - FRESH_MS;
  const reply = fresh ? turn.answers.map(({ text }) => text).join(' ') : '';
  const { spoken, speaking } = useSpoken(reply, heard);

  const answered = useRef(heard);
  useEffect(() => {
    if (answered.current === heard) {
      return;
    }
    answered.current = heard;
    void synchronizer.refresh();
    void queryClient.invalidateQueries();
    if (aloud && !isMuted()) {
      void talk.speak(reply);
    }
  }, [aloud, heard, reply]);

  const hearing = isHearing(step);
  const recording = isRecording(step);
  const thinking = sending !== null || step === 'understanding';
  const quiet = !hearing && !fresh && attempted === null;
  const mode: SphereMode = recording
    ? 'listen'
    : thinking
      ? 'think'
      : speaking || step === 'speaking'
        ? 'speak'
        : fresh && pending !== null
          ? 'wait'
          : 'idle';
  return {
    mode,
    state:
      step === 'opening'
        ? 'Abrindo o microfone'
        : step === 'understanding'
          ? 'Entendendo'
          : STATES[mode],
    hearing,
    recording,
    thinking,
    quiet,
    speaking,
    spoken,
    reply,
    loaded,
    failure: hearing ? null : failure,
    sending: sending !== null,
    request: attempted ?? turn.said,
    bySpeech: talked.spoken,
    answer: fresh && !hearing ? latest : null,
    notice: quiet && loaded ? noticeOf(messages, openedAt) : null,
    suggesting: quiet && loaded && !failure && !problem && step === 'idle',
  };
}
