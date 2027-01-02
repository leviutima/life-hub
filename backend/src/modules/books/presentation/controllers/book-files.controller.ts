import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  Req,
  StreamableFile,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import type { Principal } from '../../../../shared/application/auth/principal.js';
import { CurrentUser } from '../../../../shared/presentation/decorators/current-user.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { GetBookFileUseCase } from '../../application/use-cases/get-book-file.use-case.js';
import { RemoveBookFileUseCase } from '../../application/use-cases/remove-book-file.use-case.js';
import { SaveBookFileUseCase } from '../../application/use-cases/save-book-file.use-case.js';
import { LARGEST_BOOK } from '../../domain/epub.js';
import { imageTypeOf, SIGNATURE_LENGTH } from '../../domain/image-type.js';
import { readBody } from '../read-body.js';

const PRIVATE_CACHE = 'private, max-age=31536000, immutable';

const bookId = new ZodValidationPipe(z.string().regex(/^[\w-]{1,100}$/));

@Controller('books/:id')
export class BookFilesController {
  constructor(
    private readonly saveFile: SaveBookFileUseCase,
    private readonly getFile: GetBookFileUseCase,
    private readonly removeFile: RemoveBookFileUseCase,
  ) {}

  @Put('file')
  @HttpCode(HttpStatus.NO_CONTENT)
  async save(
    @Param('id', bookId) id: string,
    @Req() request: Request,
    @CurrentUser() { subject }: Principal,
  ): Promise<void> {
    const content = await readBody(request, LARGEST_BOOK);
    await this.saveFile.execute({ owner: subject, id, content });
  }

  @Get('file')
  @Header('Cache-Control', 'private, no-cache')
  async file(
    @Param('id', bookId) id: string,
    @CurrentUser() { subject }: Principal,
  ): Promise<StreamableFile> {
    const { path, size } = await this.getFile.execute(subject, id, 'book');
    return new StreamableFile(createReadStream(path), {
      type: 'application/epub+zip',
      disposition: `attachment; filename="${id}.epub"`,
      length: size,
    });
  }

  @Get('cover')
  @Header('Cache-Control', PRIVATE_CACHE)
  @Header('X-Content-Type-Options', 'nosniff')
  async cover(
    @Param('id', bookId) id: string,
    @CurrentUser() { subject }: Principal,
  ): Promise<StreamableFile> {
    const { path, size } = await this.getFile.execute(subject, id, 'cover');
    return new StreamableFile(createReadStream(path), {
      type: await typeOf(path),
      length: size,
    });
  }

  @Delete('file')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id', bookId) id: string,
    @CurrentUser() { subject }: Principal,
  ): Promise<void> {
    await this.removeFile.execute(subject, id);
  }
}

async function typeOf(path: string): Promise<string> {
  const file = await open(path);
  try {
    const start = new Uint8Array(SIGNATURE_LENGTH);
    await file.read(start, 0, SIGNATURE_LENGTH, 0);
    return imageTypeOf(start) ?? 'application/octet-stream';
  } finally {
    await file.close();
  }
}
