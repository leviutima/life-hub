import { createHash } from 'node:crypto';

export const SAMPLE = 1024;
export const OFFSETS = [
  0,
  ...Array.from({ length: 11 }, (_, i) => SAMPLE * 4 ** i),
];

export function documentIdIn(content: Uint8Array): string {
  const hash = createHash('md5');
  for (const offset of OFFSETS) {
    hash.update(content.subarray(offset, offset + SAMPLE));
  }
  return hash.digest('hex');
}

export const hashIn = (content: Uint8Array): string =>
  createHash('sha256').update(content).digest('hex');
