import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import type { Principal } from '../../../../shared/application/auth/principal.js';
import { Clock } from '../../../../shared/application/time/clock.js';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { CurrentUser } from '../../../../shared/presentation/decorators/current-user.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { CancelPowerCommandUseCase } from '../../application/use-cases/cancel-power-command.use-case.js';
import { GetComputerUseCase } from '../../application/use-cases/get-computer.use-case.js';
import { RequestPowerCommandUseCase } from '../../application/use-cases/request-power-command.use-case.js';
import {
  commandIdSchema,
  type CommandResponse,
  type ComputerResponse,
  requestCommandSchema,
  type RequestCommandRequest,
  toCommandResponse,
  toComputerResponse,
} from '../schemas/computer.schemas.js';

@Controller('computer')
export class ComputerController {
  constructor(
    private readonly getComputer: GetComputerUseCase,
    private readonly requestCommand: RequestPowerCommandUseCase,
    private readonly cancelCommand: CancelPowerCommandUseCase,
    private readonly clock: Clock,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async get(): Promise<ComputerResponse> {
    return toComputerResponse(await this.getComputer.execute());
  }

  @Post('commands')
  @Access('power')
  async request(
    @Body(new ZodValidationPipe(requestCommandSchema))
    { action }: RequestCommandRequest,
    @CurrentUser() user: Principal,
  ): Promise<CommandResponse> {
    const command = await this.requestCommand.execute({
      action,
      requestedBy: user.subject,
    });
    return toCommandResponse(command, this.clock.now());
  }

  @Delete('commands/:id')
  @Access('power')
  @HttpCode(HttpStatus.NO_CONTENT)
  cancel(
    @Param('id', new ZodValidationPipe(commandIdSchema)) id: string,
  ): Promise<void> {
    return this.cancelCommand.execute(id);
  }
}
