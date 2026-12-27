import { sign } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../shared/infrastructure/config/env.schema.js';
import { ManifestSigner } from '../application/ports/manifest-signer.js';

@Injectable()
export class KeyFileManifestSigner extends ManifestSigner {
  private readonly logger = new Logger(KeyFileManifestSigner.name);

  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  async sign(manifest: string): Promise<string | null> {
    const file = this.config.get('LIFEHUB_UPDATE_KEY_FILE', { infer: true });
    if (!file) {
      return null;
    }
    try {
      const key = await readFile(file, 'utf8');
      return sign('RSA-SHA256', Buffer.from(manifest), key).toString('base64');
    } catch (error) {
      this.logger.error('The app update cannot be signed', error);
      return null;
    }
  }
}
