import type { RecordWrite, SkillResult } from '../domain/skill.js';

export interface UndoableChange extends RecordWrite {
  writtenAt: string;
}

export interface SkillRequest {
  result: SkillResult | null;
  changes: UndoableChange[];
  undoneAt: Date | null;
}

export abstract class SkillRequestRepository {
  abstract claim(id: string, skill: string, now: Date): Promise<boolean>;
  abstract find(id: string): Promise<SkillRequest | null>;
  abstract finish(
    id: string,
    result: SkillResult,
    changes: readonly UndoableChange[],
  ): Promise<void>;
  abstract markUndone(id: string, now: Date): Promise<void>;
}
