import { Module } from '@nestjs/common';
import { ComputerModule } from '../computer/computer.module.js';
import { GetServerHistoryUseCase } from './application/use-cases/get-server-history.use-case.js';
import { GetServerUseCase } from './application/use-cases/get-server.use-case.js';
import { RecordMeasurementUseCase } from './application/use-cases/record-measurement.use-case.js';
import { MeasurementRepository } from './domain/repositories/measurement.repository.js';
import { PrismaMeasurementRepository } from './infrastructure/repositories/prisma-measurement.repository.js';
import { ServerAgentController } from './presentation/controllers/server-agent.controller.js';
import { ServerController } from './presentation/controllers/server.controller.js';

@Module({
  imports: [ComputerModule],
  controllers: [ServerController, ServerAgentController],
  providers: [
    { provide: MeasurementRepository, useClass: PrismaMeasurementRepository },
    RecordMeasurementUseCase,
    GetServerUseCase,
    GetServerHistoryUseCase,
  ],
  exports: [MeasurementRepository, GetServerUseCase],
})
export class ServerModule {}
