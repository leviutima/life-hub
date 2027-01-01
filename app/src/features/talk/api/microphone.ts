import {
  AudioModule,
  RecordingPresets,
  createAudioPlayer,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioRecorder,
  type RecordingOptions,
} from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import type { TalkDevice } from '../model/talk-store';

const LEVEL_EVERY_MS = 80;
const SILENT_DB = -160;
const LOADING_MS = 5000;

const RECORDING: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY!,
  isMeteringEnabled: true,
  extension: '.m4a',
  sampleRate: 16_000,
  numberOfChannels: 1,
  bitRate: 32_000,
  android: {
    outputFormat: 'mpeg4',
    audioEncoder: 'aac',
    audioSource: 'voice_recognition',
  },
};

let recorder: AudioRecorder | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
let stopPlaying: (() => void) | null = null;

export const microphone: TalkDevice = {
  allow: async () => {
    const current = await getRecordingPermissionsAsync();
    const { granted, canAskAgain } = current.granted
      ? current
      : await requestRecordingPermissionsAsync();
    return granted ? 'granted' : canAskAgain ? 'denied' : 'blocked';
  },
  record: async (onLevel) => {
    await stopRecording();
    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'doNotMix',
    });
    const current = new AudioModule.AudioRecorder({
      extension: RECORDING.extension,
    });
    recorder = current;
    await current.prepareToRecordAsync(RECORDING);
    current.record();
    const startedAt = Date.now();
    timer = setInterval(
      () =>
        onLevel(
          current.getStatus().metering ?? SILENT_DB,
          Date.now() - startedAt,
        ),
      LEVEL_EVERY_MS,
    );
  },
  finish: async () => {
    const file = await stopRecording();
    if (!file?.exists) {
      return null;
    }
    try {
      return await file.bytes();
    } finally {
      file.delete();
    }
  },
  discard: async () => {
    const file = await stopRecording();
    if (file?.exists) {
      file.delete();
    }
  },
  play: async (wav, onTime) => {
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'duckOthers',
    });
    const file = new File(Paths.cache, 'speech.wav');
    file.create({ overwrite: true });
    file.write(wav);
    const player = createAudioPlayer(file.uri, {
      updateInterval: LEVEL_EVERY_MS,
    });
    try {
      await untilTheEnd(player, onTime);
    } finally {
      stopPlaying = null;
      player.remove();
      if (file.exists) {
        file.delete();
      }
    }
  },
  silence: () => stopPlaying?.(),
};

function untilTheEnd(
  player: AudioPlayer,
  onTime: (seconds: number) => void,
): Promise<void> {
  return new Promise((resolve) => {
    const stuck = setTimeout(() => done(), LOADING_MS);
    const subscription = player.addListener(
      'playbackStatusUpdate',
      (status) => {
        if (status.playing) {
          clearTimeout(stuck);
          onTime(status.currentTime);
        }
        if (status.didJustFinish) {
          done();
        }
      },
    );
    const done = () => {
      clearTimeout(stuck);
      subscription.remove();
      player.pause();
      resolve();
    };
    stopPlaying = done;
    player.play();
  });
}

async function stopRecording(): Promise<File | null> {
  clearInterval(timer);
  const current = recorder;
  recorder = null;
  if (!current) {
    return null;
  }
  try {
    await current.stop();
    return current.uri ? new File(current.uri) : null;
  } finally {
    current.release();
  }
}
