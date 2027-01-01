const WINDOW_SECONDS = 0.05;
const LOUD = 0.22;

const NONE = () => 0;

export function envelopeOf(wav: Uint8Array): (seconds: number) => number {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const name = (at: number) => String.fromCharCode(...wav.subarray(at, at + 4));
  let rate = 0;
  for (let at = 12; at + 8 <= wav.length;) {
    const size = view.getUint32(at + 4, true);
    if (name(at) === 'fmt ' && at + 24 <= wav.length) {
      rate = view.getUint32(at + 12, true);
    }
    if (name(at) === 'data' && rate > 0) {
      const samples = Math.floor(Math.min(size, wav.length - at - 8) / 2);
      const levels = levelsOf(view, at + 8, samples, rate);
      return (seconds) => levels[Math.floor(seconds / WINDOW_SECONDS)] ?? 0;
    }
    at += 8 + size + (size % 2);
  }
  return NONE;
}

function levelsOf(
  view: DataView,
  start: number,
  samples: number,
  rate: number,
): number[] {
  const size = Math.floor(rate * WINDOW_SECONDS);
  const levels: number[] = [];
  for (let first = 0; first < samples; first += size) {
    const last = Math.min(samples, first + size);
    let sum = 0;
    for (let index = first; index < last; index += 1) {
      const value = view.getInt16(start + index * 2, true) / 32768;
      sum += value * value;
    }
    levels.push(Math.min(1, Math.sqrt(sum / (last - first)) / LOUD));
  }
  return levels;
}
