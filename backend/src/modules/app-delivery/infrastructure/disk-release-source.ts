import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../../../shared/infrastructure/config/env.schema.js';
import { ReleaseSource } from '../application/ports/release-source.js';
import type { StoredRelease } from '../domain/app-release.js';

const releaseSchema = z.object({
  versionCode: z.int().positive(),
  version: z.string().min(1),
  size: z.int().positive(),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});

@Injectable()
export class DiskReleaseSource extends ReleaseSource {
  private readonly logger = new Logger(DiskReleaseSource.name);

  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async latest(): Promise<StoredRelease | null> {
    const directory = this.config.get('LIFEHUB_RELEASES_DIR', { infer: true });
    if (!directory) {
      return null;
    }
    try {
      const release = releaseSchema.parse(
        JSON.parse(await readFile(join(directory, 'release.json'), 'utf8')),
      );
      return {
        ...release,
        path: join(directory, `life-hub-${release.versionCode}.apk`),
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        this.logger.error('The app release cannot be read', error);
      }
      return null;
    }
  }
}
