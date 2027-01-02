export interface ReaderSetup {
  url: string;
  username: string;
  password: string;
}

export interface ReaderFile {
  path: string;
  name: string;
  size: number;
}

export abstract class ReaderDevice {
  abstract check(address: string): Promise<void>;
  abstract setUp(address: string, setup: ReaderSetup): Promise<void>;
  abstract books(address: string): Promise<ReaderFile[]>;
  abstract download(
    address: string,
    file: ReaderFile,
  ): Promise<Uint8Array | null>;
}
