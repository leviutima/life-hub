import { Controller, Get, Header, Query } from '@nestjs/common';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { GetServerHistoryUseCase } from '../../application/use-cases/get-server-history.use-case.js';
import { GetServerUseCase } from '../../application/use-cases/get-server.use-case.js';
import {
  type HistoryPoint,
  type HistoryQuery,
  historyQuerySchema,
  type ServerResponse,
  toHistoryPoint,
  toServerResponse,
} from '../schemas/server.schemas.js';

@Controller('server')
export class ServerController {
  constructor(
    private readonly getServer: GetServerUseCase,
    private readonly getHistory: GetServerHistoryUseCase,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async get(): Promise<ServerResponse> {
    return toServerResponse(await this.getServer.execute());
  }

  @Get('history')
  @Header('Cache-Control', 'no-store')
  async history(
    @Query(new ZodValidationPipe(historyQuerySchema)) { hours }: HistoryQuery,
  ): Promise<HistoryPoint[]> {
    return (await this.getHistory.execute(hours)).map(toHistoryPoint);
  }
}
