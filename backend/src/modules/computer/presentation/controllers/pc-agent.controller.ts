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
import { FinishCommandUseCase } from '../../application/use-cases/finish-command.use-case.js';
import { PollCommandsUseCase } from '../../application/use-cases/poll-commands.use-case.js';
import { RecordPresenceUseCase } from '../../application/use-cases/record-presence.use-case.js';
import {
  type AgentCommandsResponse,
  commandIdSchema,
  commandResultSchema,
  type CommandResultRequest,
  pcHeartbeatSchema,
  type PcHeartbeatRequest,
  toAgentCommands,
} from '../schemas/computer.schemas.js';

@Access('pc')
@Controller('agents/pc')
export class PcAgentController {
  constructor(
    private readonly recordPresence: RecordPresenceUseCase,
    private readonly pollCommands: PollCommandsUseCase,
    private readonly finishCommand: FinishCommandUseCase,
  ) {}

  @Post('heartbeat')
  @HttpCode(HttpStatus.OK)
  async heartbeat(
    @Body(new ZodValidationPipe(pcHeartbeatSchema))
    { name, uptimeSeconds, runningCommandId }: PcHeartbeatRequest,
  ): Promise<AgentCommandsResponse> {
    await this.recordPresence.execute({ name, uptimeSeconds });
    return toAgentCommands(
      await this.pollCommands.execute({ agent: 'pc', runningCommandId }),
    );
  }

  @Post('commands/:id/result')
  @HttpCode(HttpStatus.NO_CONTENT)
  result(
    @Param('id', new ZodValidationPipe(commandIdSchema)) id: string,
    @Body(new ZodValidationPipe(commandResultSchema))
    { succeeded }: CommandResultRequest,
  ): Promise<void> {
    return this.finishCommand.execute({ agent: 'pc', id, succeeded });
  }
}
