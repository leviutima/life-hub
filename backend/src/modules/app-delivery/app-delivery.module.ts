import { Module } from '@nestjs/common';
import { ManifestSigner } from './application/ports/manifest-signer.js';
import { ReleaseSource } from './application/ports/release-source.js';
import { UpdateBundleSource } from './application/ports/update-bundle-source.js';
import { GetReleaseUseCase } from './application/use-cases/get-release.use-case.js';
import { GetUpdateFileUseCase } from './application/use-cases/get-update-file.use-case.js';
import { GetUpdateUseCase } from './application/use-cases/get-update.use-case.js';
import { DiskReleaseSource } from './infrastructure/disk-release-source.js';
import { DiskUpdateBundleSource } from './infrastructure/disk-update-bundle-source.js';
import { KeyFileManifestSigner } from './infrastructure/key-file-manifest-signer.js';
import { AppReleaseController } from './presentation/controllers/app-release.controller.js';
import { AppUpdateController } from './presentation/controllers/app-update.controller.js';

@Module({
  controllers: [AppUpdateController, AppReleaseController],
  providers: [
    { provide: UpdateBundleSource, useClass: DiskUpdateBundleSource },
    { provide: ManifestSigner, useClass: KeyFileManifestSigner },
    { provide: ReleaseSource, useClass: DiskReleaseSource },
    GetUpdateUseCase,
    GetUpdateFileUseCase,
    GetReleaseUseCase,
  ],
})
export class AppDeliveryModule {}
