import { Module } from '@nestjs/common';
import { BooksModule } from '../books/books.module.js';
import { RecordsModule } from '../records/records.module.js';
import { ReaderDevice } from './application/ports/reader-device.js';
import { Shelf } from './application/shelf.js';
import { ConnectReaderUseCase } from './application/use-cases/connect-reader.use-case.js';
import { DisconnectReaderUseCase } from './application/use-cases/disconnect-reader.use-case.js';
import { GetPositionUseCase } from './application/use-cases/get-position.use-case.js';
import { GetReaderUseCase } from './application/use-cases/get-reader.use-case.js';
import { ImportBooksUseCase } from './application/use-cases/import-books.use-case.js';
import { RecognizeReaderUseCase } from './application/use-cases/recognize-reader.use-case.js';
import { SavePositionUseCase } from './application/use-cases/save-position.use-case.js';
import { ReaderAccessRepository } from './domain/repositories/reader-access.repository.js';
import { ReaderPositionRepository } from './domain/repositories/reader-position.repository.js';
import { CrossPointDevice } from './infrastructure/crosspoint-device.js';
import { PrismaReaderAccessRepository } from './infrastructure/repositories/prisma-reader-access.repository.js';
import { PrismaReaderPositionRepository } from './infrastructure/repositories/prisma-reader-position.repository.js';
import { ReaderAccessController } from './presentation/controllers/reader-access.controller.js';
import { ReaderController } from './presentation/controllers/reader.controller.js';

@Module({
  imports: [BooksModule, RecordsModule],
  controllers: [ReaderAccessController, ReaderController],
  providers: [
    { provide: ReaderAccessRepository, useClass: PrismaReaderAccessRepository },
    {
      provide: ReaderPositionRepository,
      useClass: PrismaReaderPositionRepository,
    },
    { provide: ReaderDevice, useClass: CrossPointDevice },
    Shelf,
    ConnectReaderUseCase,
    GetReaderUseCase,
    DisconnectReaderUseCase,
    RecognizeReaderUseCase,
    GetPositionUseCase,
    SavePositionUseCase,
    ImportBooksUseCase,
  ],
})
export class ReaderModule {}
