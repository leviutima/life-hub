import type { StoredRelease } from '../../domain/app-release.js';

export abstract class ReleaseSource {
  abstract latest(): Promise<StoredRelease | null>;
}
