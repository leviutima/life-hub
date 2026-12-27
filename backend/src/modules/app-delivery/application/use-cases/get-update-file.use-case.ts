import { Injectable } from '@nestjs/common';
import type { UpdateFile } from '../../domain/app-update.js';
import { UpdateBundleSource } from '../ports/update-bundle-source.js';

@Injectable()
export class GetUpdateFileUseCase {
  constructor(private readonly bundles: UpdateBundleSource) {}

  async execute(hash: string): Promise<UpdateFile | null> {
    const bundle = await this.bundles.load();
    return (
      (bundle &&
        [bundle.launchAsset, ...bundle.assets].find(
          (file) => file.hash === hash,
        )) ??
      null
    );
  }
}
