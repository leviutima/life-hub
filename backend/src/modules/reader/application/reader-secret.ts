import { createHash, randomInt } from 'node:crypto';

const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';
const LENGTH = 24;

export const createSecret = (): string =>
  Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join(
    '',
  );

export const hashOf = (secret: string): string =>
  createHash('sha256').update(secret).digest('hex');
