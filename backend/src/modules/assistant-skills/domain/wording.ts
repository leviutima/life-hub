const LISTED = 3;

export function amount(
  count: number,
  singular: string,
  plural: string,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const quoted = (title: string) => `"${title}"`;

export function listed(titles: readonly string[]): string {
  const shown = titles.slice(0, LISTED).map(quoted);
  const hidden = titles.length - shown.length;
  if (hidden > 0) {
    return `${shown.join(', ')} e mais ${hidden}`;
  }
  return shown.length > 1
    ? `${shown.slice(0, -1).join(', ')} e ${shown.at(-1)}`
    : (shown[0] ?? '');
}

export const percent = (value: number) => `${Math.round(value)}%`;
