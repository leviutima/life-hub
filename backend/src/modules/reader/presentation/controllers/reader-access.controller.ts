import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { z } from 'zod';
import type { Principal } from '../../../../shared/application/auth/principal.js';
import { CurrentUser } from '../../../../shared/presentation/decorators/current-user.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { ConnectReaderUseCase } from '../../application/use-cases/connect-reader.use-case.js';
import { DisconnectReaderUseCase } from '../../application/use-cases/disconnect-reader.use-case.js';
import { GetReaderUseCase } from '../../application/use-cases/get-reader.use-case.js';

const connectSchema = z.object({
  address: z.ipv4().regex(/^(?:192\.168|10\.\d+)\./),
});

@Controller('reader-access')
export class ReaderAccessController {
  constructor(
    private readonly getReader: GetReaderUseCase,
    private readonly connectReader: ConnectReaderUseCase,
    private readonly disconnectReader: DisconnectReaderUseCase,
  ) {}

  @Get()
  async get(@CurrentUser() { subject }: Principal) {
    const { available, access } = await this.getReader.execute(subject);
    return {
      available,
      connectedAt: access?.connectedAt ?? null,
      seenAt: access?.seenAt ?? null,
    };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async connect(
    @Body(new ZodValidationPipe(connectSchema))
    { address }: z.output<typeof connectSchema>,
    @CurrentUser() principal: Principal,
  ) {
    await this.connectReader.execute(principal.subject, address);
    return this.get(principal);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async disconnect(@CurrentUser() { subject }: Principal): Promise<void> {
    await this.disconnectReader.execute(subject);
  }
}
