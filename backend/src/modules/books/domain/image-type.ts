const SIGNATURES: [type: string, bytes: number[], offset: number][] = [
  ['image/jpeg', [0xff, 0xd8, 0xff], 0],
  ['image/png', [0x89, 0x50, 0x4e, 0x47], 0],
  ['image/gif', [0x47, 0x49, 0x46, 0x38], 0],
  ['image/webp', [0x57, 0x45, 0x42, 0x50], 8],
];

export const SIGNATURE_LENGTH = 12;

export function imageTypeOf(content: Uint8Array): string | null {
  const found = SIGNATURES.find(([, bytes, offset]) =>
    bytes.every((byte, index) => content[offset + index] === byte),
  );
  return found?.[0] ?? null;
}
