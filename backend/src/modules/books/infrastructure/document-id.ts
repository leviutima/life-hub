import { createHash } from 'node:crypto';
import { open } from 'node:fs/promises';
import { OFFSETS, SAMPLE } from '../domain/fingerprint.js';

export async function documentIdOf(path: string): Promise<string> {
  const file = await open(path);
  try {
    const hash = createHash('md5');
    const sample = new Uint8Array(SAMPLE);
    for (const offset of OFFSETS) {
      const { bytesRead } = await file.read(sample, 0, SAMPLE, offset);
      hash.update(sample.subarray(0, bytesRead));
    }
    return hash.digest('hex');
  } finally {
    await file.close();
  }
}
