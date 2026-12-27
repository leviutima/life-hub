import { Injectable } from '@nestjs/common';
import type { StoredRelease } from '../../domain/app-release.js';
import { ReleaseSource } from '../ports/release-source.js';

@Injectable()
export class GetReleaseUseCase {
  constructor(private readonly releases: ReleaseSource) {}

  execute(): Promise<StoredRelease | null> {
    return this.releases.latest();
  }
}
