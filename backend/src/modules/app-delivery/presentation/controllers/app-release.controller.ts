import { createReadStream } from 'node:fs';
import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  ParseIntPipe,
  StreamableFile,
} from '@nestjs/common';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { GetReleaseUseCase } from '../../application/use-cases/get-release.use-case.js';
import {
  type ReleaseResponse,
  toReleaseResponse,
} from '../schemas/release.schemas.js';

@Access('public')
@Controller('app/release')
export class AppReleaseController {
  constructor(private readonly getRelease: GetReleaseUseCase) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async latest(): Promise<ReleaseResponse> {
    return toReleaseResponse(await this.getRelease.execute());
  }

  @Get(':versionCode/life-hub.apk')
  @Header('Cache-Control', 'no-store')
  async download(
    @Param('versionCode', ParseIntPipe) versionCode: number,
  ): Promise<StreamableFile> {
    const release = await this.getRelease.execute();
    if (release?.versionCode !== versionCode) {
      throw new NotFoundException();
    }
    return new StreamableFile(createReadStream(release.path), {
      type: 'application/vnd.android.package-archive',
      disposition: `attachment; filename="life-hub-${release.version}.apk"`,
      length: release.size,
    });
  }
}
