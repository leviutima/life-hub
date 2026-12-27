import type { AppRelease } from '../../domain/app-release.js';

export interface ReleaseResponse {
  release: AppRelease | null;
}

export function toReleaseResponse(release: AppRelease | null): ReleaseResponse {
  if (!release) {
    return { release: null };
  }
  const { versionCode, version, size, sha256 } = release;
  return { release: { versionCode, version, size, sha256 } };
}
