export abstract class ManifestSigner {
  abstract sign(manifest: string): Promise<string | null>;
}
