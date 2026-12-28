import type {
  RecordData,
  RecordKey,
} from '../../records/domain/entities/record.entity.js';
import type { Day } from './calendar.js';

export interface SkillCall {
  requestId: string;
  values: Readonly<Record<string, string>>;
  confirmed: boolean;
  today: Day;
  timeZone: string;
}

export interface SkillItem {
  title: string;
  detail?: string;
  done?: boolean;
}

export interface SkillChoice {
  label: string;
  values: Record<string, string>;
}

export interface SkillResult {
  situation: string;
  values?: Record<string, string>;
  notFound?: boolean;
  confirm?: boolean;
  items?: SkillItem[];
  choices?: SkillChoice[];
  undo?: boolean;
}

export interface RecordWrite extends RecordKey {
  data: RecordData | null;
}

export interface SkillOutcome {
  result: SkillResult;
  writes?: RecordWrite[];
}
