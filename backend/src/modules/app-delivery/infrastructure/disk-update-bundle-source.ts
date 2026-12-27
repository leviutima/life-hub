import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../../../shared/infrastructure/config/env.schema.js';
import { UpdateBundleSource } from '../application/ports/update-bundle-source.js';
import type { UpdateBundle, UpdateFile } from '../domain/app-update.js';

const metadataSchema = z.object({
  fileMetadata: z.object({
    android: z.object({
      bundle: z.string().min(1),
      assets: z.array(z.object({ path: z.string().min(1), ext: z.string() })),
    }),
  }),
});

const updateSchema = z.object({
  createdAt: z.iso.datetime(),
  runtimeVersion: z.string().min(1),
});

const CONTENT_TYPES: Record<string, string> = {
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  json: 'application/json',
  otf: 'font/otf',
  png: 'image/png',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  webp: 'image/webp',
  xml: 'application/xml',
};

@Injectable()
export class DiskUpdateBundleSource extends UpdateBundleSource {
  private readonly logger = new Logger(DiskUpdateBundleSource.name);
  private bundle: Promise<UpdateBundle | null> | null = null;

  constructor(private readonly config: ConfigService<Env, true>) {
    super();
  }

  load(): Promise<UpdateBundle | null> {
    this.bundle ??= this.read().catch((error: unknown) => {
      this.logger.error('The app update cannot be read', error);
      return null;
    });
    return this.bundle;
  }

  private async read(): Promise<UpdateBundle | null> {
    const directory = this.config.get('LIFEHUB_UPDATE_DIR', { infer: true });
    if (!directory || !existsSync(join(directory, 'metadata.json'))) {
      return null;
    }
    const json = async (name: string): Promise<unknown> =>
      JSON.parse(await readFile(join(directory, name), 'utf8'));

    const { android } = metadataSchema.parse(
      await json('metadata.json'),
    ).fileMetadata;
    const [launchAsset, ...assets] = await Promise.all([
      describeFile(
        directory,
        android.bundle,
        'bundle',
        'application/javascript',
      ),
      ...android.assets.map(({ path, ext }) =>
        describeFile(
          directory,
          path,
          ext,
          CONTENT_TYPES[ext.toLowerCase()] ?? 'application/octet-stream',
        ),
      ),
    ]);
    return {
      ...updateSchema.parse(await json('update.json')),
      expoConfig: z
        .record(z.string(), z.unknown())
        .parse(await json('expo-config.json')),
      launchAsset: launchAsset!,
      assets,
    };
  }
}

async function describeFile(
  directory: string,
  name: string,
  extension: string,
  contentType: string,
): Promise<UpdateFile> {
  const path = join(directory, name.replaceAll('\\', '/'));
  const content = await readFile(path);
  return {
    hash: createHash('sha256').update(content).digest('base64url'),
    key: createHash('md5').update(content).digest('hex'),
    contentType,
    fileExtension: `.${extension}`,
    path,
    size: content.length,
  };
}
