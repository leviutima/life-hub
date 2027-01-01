export interface ReaderPosition {
  document: string;
  progress: string;
  percentage: number;
  device: string;
  deviceId: string;
  at: Date;
}

export interface StoredPosition extends ReaderPosition {
  bookId: string | null;
}
