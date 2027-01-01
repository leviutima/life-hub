export interface ReaderSetup {
  url: string;
  username: string;
  password: string;
}

export abstract class ReaderDevice {
  abstract setUp(address: string, setup: ReaderSetup): Promise<void>;
}
