export interface HistoryEvent {
  id: string;
  type: string;
  at: Date;
  data: Record<string, unknown>;
}

export interface HistoryMeasurement {
  name: string;
  label: string;
  at: Date;
  value: number;
}
