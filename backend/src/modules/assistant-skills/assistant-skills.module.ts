import { Module } from '@nestjs/common';
import { ComputerModule } from '../computer/computer.module.js';
import { RecordsModule } from '../records/records.module.js';
import { ServerModule } from '../server/server.module.js';
import { SkillRequestRepository } from './application/skill-request.repository.js';
import { RunSkillUseCase } from './application/use-cases/run-skill.use-case.js';
import { UndoSkillUseCase } from './application/use-cases/undo-skill.use-case.js';
import { PrismaSkillRequestRepository } from './infrastructure/prisma-skill-request.repository.js';
import { SkillsController } from './presentation/controllers/skills.controller.js';

@Module({
  imports: [ComputerModule, RecordsModule, ServerModule],
  controllers: [SkillsController],
  providers: [
    {
      provide: SkillRequestRepository,
      useClass: PrismaSkillRequestRepository,
    },
    RunSkillUseCase,
    UndoSkillUseCase,
  ],
})
export class AssistantSkillsModule {}
