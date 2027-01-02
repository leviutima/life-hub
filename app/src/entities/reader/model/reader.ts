import { z } from 'zod';
import { bookImportSchema } from './book-import';

export const readerSchema = z.object({
  available: z.boolean(),
  connectedAt: z.string().nullable(),
  seenAt: z.string().nullable(),
  import: bookImportSchema.nullable().default(null),
});

export type Reader = z.infer<typeof readerSchema>;

const ADDRESS = /^(?:192\.168|10\.\d{1,3})\.\d{1,3}\.\d{1,3}$/;

export function addressIn(text: string): string | null {
  const plain = text
    .trim()
    .replace(/^http:\/\//i, '')
    .replace(/\/+$/, '')
    .replaceAll(',', '.');
  return ADDRESS.test(plain) &&
    plain.split('.').every((part) => Number(part) <= 255)
    ? plain
    : null;
}
