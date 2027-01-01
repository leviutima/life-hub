import { createReadStream } from 'node:fs';
import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Put,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { GetBookFileUseCase } from '../../../books/application/use-cases/get-book-file.use-case.js';
import { Shelf } from '../../application/shelf.js';
import { GetPositionUseCase } from '../../application/use-cases/get-position.use-case.js';
import { SavePositionUseCase } from '../../application/use-cases/save-position.use-case.js';
import { ReaderOwner } from '../decorators/reader-owner.decorator.js';
import { ReaderGuard } from '../guards/reader.guard.js';
import { CATALOG_TYPE, catalogOf } from '../opds.js';

const pageSchema = z.coerce.number().int().min(1).max(10_000).default(1);
const bookIdSchema = z.string().regex(/^[\w-]{1,100}$/);
const documentSchema = z.string().regex(/^[0-9a-f]{32}$/);
const positionSchema = z.object({
  document: documentSchema,
  progress: z.string().max(2000),
  percentage: z.number(),
  device: z.string().max(100).default(''),
  device_id: z.string().max(100).default(''),
  metadata: z
    .object({
      title: z.string().default(''),
      authors: z.string().default(''),
    })
    .default({ title: '', authors: '' }),
});

const seconds = (moment: Date) => Math.floor(moment.getTime() / 1000);

@Controller('reader')
@Access('public')
@UseGuards(ReaderGuard)
export class ReaderController {
  constructor(
    private readonly shelf: Shelf,
    private readonly getFile: GetBookFileUseCase,
    private readonly getPosition: GetPositionUseCase,
    private readonly savePosition: SavePositionUseCase,
  ) {}

  @Get('users/auth')
  authenticate() {
    return { authorized: 'OK' };
  }

  @Get('opds')
  @Header('Content-Type', CATALOG_TYPE)
  async catalog(
    @Query('page', new ZodValidationPipe(pageSchema)) page: number,
    @ReaderOwner() owner: string,
  ): Promise<string> {
    return catalogOf(await this.shelf.withFile(owner), page);
  }

  @Get('books/:id/book.epub')
  async book(
    @Param('id', new ZodValidationPipe(bookIdSchema)) id: string,
    @ReaderOwner() owner: string,
  ): Promise<StreamableFile> {
    const { path, size } = await this.getFile.execute(owner, id, 'book');
    return new StreamableFile(createReadStream(path), {
      type: 'application/epub+zip',
      length: size,
    });
  }

  @Get('syncs/progress/:document')
  async position(
    @Param('document', new ZodValidationPipe(documentSchema)) document: string,
    @ReaderOwner() owner: string,
  ) {
    const { progress, percentage, device, deviceId, at } =
      await this.getPosition.execute(owner, document);
    return {
      document,
      progress,
      percentage,
      device,
      device_id: deviceId,
      timestamp: seconds(at),
    };
  }

  @Put('syncs/progress')
  async save(
    @Body(new ZodValidationPipe(positionSchema))
    body: z.output<typeof positionSchema>,
    @ReaderOwner() owner: string,
  ) {
    const { document, progress, percentage, device, metadata } = body;
    const at = await this.savePosition.execute({
      owner,
      document,
      progress,
      percentage,
      device,
      deviceId: body.device_id,
      title: metadata.title,
      author: metadata.authors,
    });
    return { document, timestamp: seconds(at) };
  }
}
