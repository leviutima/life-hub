import { Module } from '@nestjs/common';
import { RecordsModule } from '../records/records.module.js';
import { BookFiles } from './application/ports/book-files.js';
import { EpubReader } from './application/ports/epub-reader.js';
import { GetBookFileUseCase } from './application/use-cases/get-book-file.use-case.js';
import { RemoveBookFileUseCase } from './application/use-cases/remove-book-file.use-case.js';
import { SaveBookFileUseCase } from './application/use-cases/save-book-file.use-case.js';
import { DiskBookFiles } from './infrastructure/disk-book-files.js';
import { ZipEpubReader } from './infrastructure/zip-epub-reader.js';
import { BookFilesController } from './presentation/controllers/book-files.controller.js';

@Module({
  imports: [RecordsModule],
  controllers: [BookFilesController],
  providers: [
    { provide: BookFiles, useClass: DiskBookFiles },
    { provide: EpubReader, useClass: ZipEpubReader },
    SaveBookFileUseCase,
    GetBookFileUseCase,
    RemoveBookFileUseCase,
  ],
  exports: [BookFiles, EpubReader, GetBookFileUseCase, SaveBookFileUseCase],
})
export class BooksModule {}
