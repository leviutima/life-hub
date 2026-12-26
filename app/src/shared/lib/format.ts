const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function formatNumber(value: number, digits = 0): string {
  return value.toFixed(digits).replace('.', ',');
}

export function formatPercent(value: number): string {
  return `${formatNumber(value)}%`;
}

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${formatNumber(value, unit > 1 && value < 10 ? 1 : 0)} ${units[unit]}`;
}

export function formatDuration(seconds: number): string {
  const parts = (big: number, bigUnit: string, small: number, unit: string) =>
    small === 0 ? `${big} ${bigUnit}` : `${big} ${bigUnit} ${small} ${unit}`;
  if (seconds < MINUTE) {
    return 'menos de 1 min';
  }
  if (seconds < HOUR) {
    return `${Math.floor(seconds / MINUTE)} min`;
  }
  if (seconds < DAY) {
    return parts(
      Math.floor(seconds / HOUR),
      'h',
      Math.floor((seconds % HOUR) / MINUTE),
      'min',
    );
  }
  return parts(
    Math.floor(seconds / DAY),
    'd',
    Math.floor((seconds % DAY) / HOUR),
    'h',
  );
}

export function formatAgo(moment: string, now: number): string {
  const seconds = Math.max(0, (now - Date.parse(moment)) / 1000);
  return seconds < MINUTE ? 'agora há pouco' : `há ${formatDuration(seconds)}`;
}
