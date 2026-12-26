import { Controller, Get, Header, HttpStatus, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { Access } from '../../../../shared/presentation/decorators/access.decorator.js';
import { openApiSchema } from '../../../../shared/presentation/openapi/openapi-schema.js';
import { CheckReadinessUseCase } from '../../application/use-cases/check-readiness.use-case.js';
import {
  healthResponseSchema,
  type HealthResponse,
} from '../schemas/health.schemas.js';

@ApiTags('Health')
@Access('public')
@Controller('health')
export class HealthController {
  constructor(private readonly checkReadiness: CheckReadinessUseCase) {}

  @Get('live')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Tell whether the process answers',
    description: 'Does not touch the database. Restart Life Hub when it fails.',
  })
  @ApiOkResponse({ schema: openApiSchema(healthResponseSchema) })
  live(): HealthResponse {
    return { status: 'ok' };
  }

  @Get('ready')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Tell whether Life Hub can serve requests',
    description: 'Fails when the database does not answer within 2 seconds.',
  })
  @ApiOkResponse({ schema: openApiSchema(healthResponseSchema) })
  @ApiServiceUnavailableResponse({
    schema: openApiSchema(healthResponseSchema),
  })
  async ready(
    @Res({ passthrough: true }) response: Response,
  ): Promise<HealthResponse> {
    if (await this.checkReadiness.execute()) {
      return { status: 'ok' };
    }
    response.status(HttpStatus.SERVICE_UNAVAILABLE);
    return { status: 'unavailable' };
  }
}
