const SECOND_MS = 1000;

export interface Countdown {
  text: string;
  percent: number;
}

export function countdownOf(
  from: number,
  until: number,
  now: number,
): Countdown {
  const left = Math.min(until - from, Math.max(0, until - now));
  const seconds = Math.ceil(left / SECOND_MS);
  const rest = String(seconds % 60).padStart(2, '0');
  return {
    text: `${Math.floor(seconds / 60)}:${rest}`,
    percent: until > from ? 100 - (left / (until - from)) * 100 : 100,
  };
}
