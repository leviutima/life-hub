import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../shared/infrastructure/config/env.schema.js';
import type { UpdateBundle, UpdateFile } from '../../domain/app-update.js';
import { ManifestSigner } from '../ports/manifest-signer.js';
import { UpdateBundleSource } from '../ports/update-bundle-source.js';

export interface SignedUpdate {
  id: string;
  runtimeVersion: string;
  manifest: string;
  signature: string;
}

export interface UpdateQuery {
  platform?: string;
  runtimeVersion?: string;
  currentId?: string;
}

@Injectable()
export class GetUpdateUseCase {
  private signed: Promise<SignedUpdate | null> | null = null;

  constructor(
    private readonly bundles: UpdateBundleSource,
    private readonly signer: ManifestSigner,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async execute({
    platform,
    runtimeVersion,
    currentId,
  }: UpdateQuery): Promise<SignedUpdate | null> {
    this.signed ??= this.prepare();
    const update = await this.signed;
    return update &&
      platform === 'android' &&
      runtimeVersion === update.runtimeVersion &&
      currentId?.toLowerCase() !== update.id
      ? update
      : null;
  }

  private async prepare(): Promise<SignedUpdate | null> {
    const publicUrl = this.config.get('LIFEHUB_PUBLIC_URL', { infer: true });
    const bundle = await this.bundles.load();
    if (!bundle || !publicUrl) {
      return null;
    }
    const content = this.describe(bundle, publicUrl);
    const id = uuidOf(JSON.stringify(content));
    const manifest = JSON.stringify({ id, ...content });
    const signature = await this.signer.sign(manifest);
    return signature
      ? { id, runtimeVersion: bundle.runtimeVersion, manifest, signature }
      : null;
  }

  private describe(
    {
      createdAt,
      runtimeVersion,
      expoConfig,
      launchAsset,
      assets,
    }: UpdateBundle,
    publicUrl: string,
  ) {
    const urlOf = ({ hash }: UpdateFile) =>
      `${publicUrl}/app/update/files/${hash}`;
    return {
      createdAt,
      runtimeVersion,
      launchAsset: {
        hash: launchAsset.hash,
        key: launchAsset.key,
        contentType: launchAsset.contentType,
        url: urlOf(launchAsset),
      },
      assets: assets.map((asset) => ({
        hash: asset.hash,
        key: asset.key,
        contentType: asset.contentType,
        fileExtension: asset.fileExtension,
        url: urlOf(asset),
      })),
      metadata: {},
      extra: {
        expoClient: {
          ...expoConfig,
          extra: {
            ...(expoConfig['extra'] as object | undefined),
            lifeHubUrl: publicUrl,
            issuer: this.config.get('LIFEHUB_ISSUER', { infer: true }),
            assistantUrl: this.config.get('LIFEHUB_ASSISTANT_URL', {
              infer: true,
            }),
          },
        },
      },
    };
  }
}

function uuidOf(content: string): string {
  const hex = createHash('sha256').update(content).digest('hex');
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `8${hex.slice(13, 16)}`,
    `${variant}${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}
