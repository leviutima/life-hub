const NO_SOUND_DB = -100;
const QUIETEST_DB = -60;
const VOICE_DB = -42;
const ABOVE_NOISE_DB = 6;
const NOISE_WINDOW_MS = 5000;
const NOISE_SHARE = 0.1;
const VOICE_SAMPLES = 3;
const SHORTEST_SPEECH_MS = 200;
const PAUSE_MS = 1300;
const SHORT_PAUSE_MS = 600;
const NO_SPEECH_MS = 6000;
const LONGEST_MS = 20_000;

export type Hearing = 'waiting' | 'speaking' | 'pausing' | 'done' | 'nothing';

export class EndOfSpeech {
  private readonly recent: { at: number; db: number }[] = [];
  private last = 0;
  private spoken = 0;
  private lastVoice = 0;
  private loudSamples = 0;
  private loudMs = 0;

  hear(decibels: number, at: number): Hearing {
    const db = Math.max(QUIETEST_DB, decibels);
    if (decibels > NO_SOUND_DB) {
      this.recent.push({ at, db });
    }
    while (this.recent[0] && at - this.recent[0].at > NOISE_WINDOW_MS) {
      this.recent.shift();
    }
    if (db > Math.max(VOICE_DB, this.noise(db) + ABOVE_NOISE_DB)) {
      this.loudSamples += 1;
      this.loudMs += at - this.last;
    } else {
      this.loudSamples = 0;
      this.loudMs = 0;
    }
    if (this.loudSamples >= VOICE_SAMPLES) {
      this.spoken += this.loudMs;
      this.loudMs = 0;
      this.lastVoice = at;
    }
    this.last = at;
    if (this.spoken < SHORTEST_SPEECH_MS) {
      return at >= NO_SPEECH_MS ? 'nothing' : 'waiting';
    }
    const pause = at - this.lastVoice;
    if (pause >= PAUSE_MS || at >= LONGEST_MS) {
      return 'done';
    }
    return pause >= SHORT_PAUSE_MS ? 'pausing' : 'speaking';
  }

  private noise(db: number): number {
    const levels = this.recent.map((sample) => sample.db).sort((a, b) => a - b);
    return Math.min(levels[Math.floor(levels.length * NOISE_SHARE)] ?? db, db);
  }
}

export function loudness(decibels: number): number {
  return Math.min(1, Math.max(0, (decibels - QUIETEST_DB - 10) / 50));
}
