export interface AppRelease {
  versionCode: number;
  version: string;
  size: number;
  sha256: string;
}

export interface StoredRelease extends AppRelease {
  path: string;
}
