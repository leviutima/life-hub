import type { UpdateBundle } from '../../domain/app-update.js';

export abstract class UpdateBundleSource {
  abstract load(): Promise<UpdateBundle | null>;
}
