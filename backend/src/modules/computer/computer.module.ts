import { Module } from '@nestjs/common';
import { CancelPowerCommandUseCase } from './application/use-cases/cancel-power-command.use-case.js';
import { FinishCommandUseCase } from './application/use-cases/finish-command.use-case.js';
import { GetComputerUseCase } from './application/use-cases/get-computer.use-case.js';
import { PollCommandsUseCase } from './application/use-cases/poll-commands.use-case.js';
import { RecordPresenceUseCase } from './application/use-cases/record-presence.use-case.js';
import { RequestPowerCommandUseCase } from './application/use-cases/request-power-command.use-case.js';
import { ComputerPresenceRepository } from './domain/repositories/computer-presence.repository.js';
import { PowerCommandRepository } from './domain/repositories/power-command.repository.js';
import { PrismaComputerPresenceRepository } from './infrastructure/repositories/prisma-computer-presence.repository.js';
import { PrismaPowerCommandRepository } from './infrastructure/repositories/prisma-power-command.repository.js';
import { ComputerController } from './presentation/controllers/computer.controller.js';
import { PcAgentController } from './presentation/controllers/pc-agent.controller.js';

@Module({
  controllers: [ComputerController, PcAgentController],
  providers: [
    { provide: PowerCommandRepository, useClass: PrismaPowerCommandRepository },
    {
      provide: ComputerPresenceRepository,
      useClass: PrismaComputerPresenceRepository,
    },
    RequestPowerCommandUseCase,
    CancelPowerCommandUseCase,
    PollCommandsUseCase,
    FinishCommandUseCase,
    RecordPresenceUseCase,
    GetComputerUseCase,
  ],
  exports: [
    ComputerPresenceRepository,
    PollCommandsUseCase,
    FinishCommandUseCase,
    GetComputerUseCase,
    RequestPowerCommandUseCase,
  ],
})
export class ComputerModule {}
