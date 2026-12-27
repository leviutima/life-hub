export interface UpdateFile {
  hash: string;
  key: string;
  contentType: string;
  fileExtension: string;
  path: string;
  size: number;
}

export interface UpdateBundle {
  createdAt: string;
  runtimeVersion: string;
  expoConfig: Record<string, unknown>;
  launchAsset: UpdateFile;
  assets: UpdateFile[];
}
