import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import type { Principal } from '../../../../shared/application/auth/principal.js';
import { CurrentUser } from '../../../../shared/presentation/decorators/current-user.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { SyncRecordsUseCase } from '../../application/use-cases/sync-records.use-case.js';
import {
  checkChanges,
  type SyncRequest,
  syncRequestSchema,
  type SyncResponse,
  toSyncResponse,
} from '../schemas/sync.schemas.js';

@Controller('sync')
export class SyncController {
  constructor(private readonly syncRecords: SyncRecordsUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async sync(
    @Body(new ZodValidationPipe(syncRequestSchema))
    { cursor, changes }: SyncRequest,
    @CurrentUser() { subject }: Principal,
  ): Promise<SyncResponse> {
    const { valid, rejected } = checkChanges(changes);
    return toSyncResponse(
      await this.syncRecords.execute({
        owner: subject,
        cursor,
        changes: valid,
      }),
      rejected,
    );
  }
}
