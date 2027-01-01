import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { keyOf } from '../../../records/domain/entities/record.entity.js';
import { RecordRepository } from '../../../records/domain/repositories/record.repository.js';
import type { SkillResult } from '../../domain/skill.js';
import { write } from '../../../records/application/record-writer.js';
import { SkillRequestRepository } from '../skill-request.repository.js';

@Injectable()
export class UndoSkillUseCase {
  constructor(
    private readonly records: RecordRepository,
    private readonly requests: SkillRequestRepository,
    private readonly clock: Clock,
  ) {}

  async execute(owner: string, requestId: string): Promise<SkillResult> {
    const request = await this.requests.find(requestId);
    if (!request || request.changes.length === 0) {
      return { situation: 'nada_para_desfazer' };
    }
    if (request.undoneAt) {
      return { situation: 'desfeito' };
    }
    const { changes } = request;
    const now = this.clock.now();
    const undone = await this.records.exclusively(owner, async (records) => {
      const current = new Map(
        (await records.find(changes)).map((record) => [
          keyOf(record),
          record.editedAt.toISOString(),
        ]),
      );
      if (changes.some((item) => current.get(keyOf(item)) !== item.writtenAt)) {
        return false;
      }
      await write(
        records,
        changes.map(({ kind, id, data }) => ({ kind, id, data })),
        now,
      );
      return true;
    });
    if (!undone) {
      return { situation: 'nao_da_para_desfazer' };
    }
    await this.requests.markUndone(requestId, now);
    return { situation: 'desfeito' };
  }
}
