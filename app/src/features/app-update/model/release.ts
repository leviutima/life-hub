import { z } from 'zod';

export const releaseAnswerSchema = z.object({
  release: z
    .object({
      versionCode: z.int().positive(),
      version: z.string(),
      size: z.int().positive(),
      sha256: z.string(),
    })
    .nullable(),
});

export type Release = NonNullable<
  z.infer<typeof releaseAnswerSchema>['release']
>;

export function newerRelease(
  release: Release | null | undefined,
  installed: string | null,
): Release | null {
  return release && installed && release.versionCode > Number(installed)
    ? release
    : null;
}
