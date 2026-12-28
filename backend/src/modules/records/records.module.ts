import { Module } from '@nestjs/common';
import { SyncRecordsUseCase } from './application/use-cases/sync-records.use-case.js';
import { RecordRepository } from './domain/repositories/record.repository.js';
import { PrismaRecordRepository } from './infrastructure/repositories/prisma-record.repository.js';
import { SyncController } from './presentation/controllers/sync.controller.js';

@Module({
  controllers: [SyncController],
  providers: [
    { provide: RecordRepository, useClass: PrismaRecordRepository },
    SyncRecordsUseCase,
  ],
  exports: [RecordRepository],
})
export class RecordsModule {}
