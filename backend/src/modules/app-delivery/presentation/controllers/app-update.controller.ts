import { createReadStream } from 'node:fs';
import {
  Controller,
  Get,
  Header,
  Headers,
  HttpStatus,
  NotFoundException,
  Param,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { Response } from 'express';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { GetUpdateFileUseCase } from '../../application/use-cases/get-update-file.use-case.js';
import { GetUpdateUseCase } from '../../application/use-cases/get-update.use-case.js';

@Access('public')
@Controller('app/update')
export class AppUpdateController {
  constructor(
    private readonly getUpdate: GetUpdateUseCase,
    private readonly getUpdateFile: GetUpdateFileUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, max-age=0')
  @Header('expo-protocol-version', '1')
  @Header('expo-sfv-version', '0')
  async update(
    @Res({ passthrough: true }) response: Response,
    @Headers('expo-platform') platform?: string,
    @Headers('expo-runtime-version') runtimeVersion?: string,
    @Headers('expo-current-update-id') currentId?: string,
  ): Promise<string | undefined> {
    const update = await this.getUpdate.execute({
      platform,
      runtimeVersion,
      currentId,
    });
    if (!update) {
      response.status(HttpStatus.NO_CONTENT);
      return undefined;
    }
    response.setHeader('Content-Type', 'application/expo+json');
    response.setHeader(
      'expo-signature',
      `sig="${update.signature}", keyid="main", alg="rsa-v1_5-sha256"`,
    );
    return update.manifest;
  }

  @Get('files/:hash')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async file(@Param('hash') hash: string): Promise<StreamableFile> {
    const file = await this.getUpdateFile.execute(hash);
    if (!file) {
      throw new NotFoundException();
    }
    return new StreamableFile(createReadStream(file.path), {
      type: file.contentType,
      length: file.size,
    });
  }
}
