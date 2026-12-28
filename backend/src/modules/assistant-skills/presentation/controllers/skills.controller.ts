import {
  Body,
  Controller,
  GatewayTimeoutException,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../shared/infrastructure/config/env.schema.js';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { ZodValidationPipe } from '../../../../shared/presentation/pipes/zod-validation.pipe.js';
import { RunSkillUseCase } from '../../application/use-cases/run-skill.use-case.js';
import { UndoSkillUseCase } from '../../application/use-cases/undo-skill.use-case.js';
import { RequestUnfinishedError } from '../../domain/errors.js';
import type { SkillResult } from '../../domain/skill.js';
import type { SkillName } from '../../domain/skills.js';
import {
  requestIdSchema,
  type SkillCallBody,
  skillCallSchema,
  skillNameSchema,
} from '../schemas/skill.schemas.js';

@Controller('assistant')
@Access('assistant')
export class SkillsController {
  constructor(
    private readonly runSkill: RunSkillUseCase,
    private readonly undoSkill: UndoSkillUseCase,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Post('skills/:name')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async run(
    @Param('name', new ZodValidationPipe(skillNameSchema)) name: SkillName,
    @Body(new ZodValidationPipe(skillCallSchema)) call: SkillCallBody,
  ): Promise<SkillResult> {
    try {
      return await this.runSkill.execute(this.owner(), name, call);
    } catch (error) {
      if (error instanceof RequestUnfinishedError) {
        throw new GatewayTimeoutException({
          statusCode: 504,
          error: 'request_unfinished',
          message: error.message,
        });
      }
      throw error;
    }
  }

  @Post('requests/:id/undo')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  undo(
    @Param('id', new ZodValidationPipe(requestIdSchema)) id: string,
  ): Promise<SkillResult> {
    return this.undoSkill.execute(this.owner(), id);
  }

  private owner(): string {
    return this.config.getOrThrow('LIFEHUB_ASSISTANT_OWNER', { infer: true })!;
  }
}
