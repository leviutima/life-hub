import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { FinishCommandUseCase } from '../../../computer/application/use-cases/finish-command.use-case.js';
import { PollCommandsUseCase } from '../../../computer/application/use-cases/poll-commands.use-case.js';
import {
  type AgentCommandsResponse,
  commandIdSchema,
  commandResultSchema,
  type CommandResultRequest,
  toAgentCommands,
} from '../../../computer/presentation/schemas/computer.schemas.js';
import { RecordMeasurementUseCase } from '../../application/use-cases/record-measurement.use-case.js';
import {
  type Measurement,
  measurementSchema,
} from '../../domain/measurement.js';

@Access('server')
@Controller('agents/server')
export class ServerAgentController {
  constructor(
    private readonly recordMeasurement: RecordMeasurementUseCase,
    private readonly pollCommands: PollCommandsUseCase,
    private readonly finishCommand: FinishCommandUseCase,
  ) {}

  @Post('measurements')
  @HttpCode(HttpStatus.NO_CONTENT)
  measure(
    @Body(new ZodValidationPipe(measurementSchema)) measurement: Measurement,
  ): Promise<void> {
    return this.recordMeasurement.execute(measurement);
  }

  @Post('commands/next')
  @HttpCode(HttpStatus.OK)
  async next(): Promise<AgentCommandsResponse> {
    return toAgentCommands(
      await this.pollCommands.execute({ agent: 'server' }),
    );
  }

  @Post('commands/:id/result')
  @HttpCode(HttpStatus.NO_CONTENT)
  result(
    @Param('id', new ZodValidationPipe(commandIdSchema)) id: string,
    @Body(new ZodValidationPipe(commandResultSchema))
    { succeeded }: CommandResultRequest,
  ): Promise<void> {
    return this.finishCommand.execute({ agent: 'server', id, succeeded });
  }
}
