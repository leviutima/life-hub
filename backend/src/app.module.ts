import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { AppDeliveryModule } from './modules/app-delivery/app-delivery.module.js';
import { AssistantSkillsModule } from './modules/assistant-skills/assistant-skills.module.js';
import { BooksModule } from './modules/books/books.module.js';
import { ComputerModule } from './modules/computer/computer.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { HistoryForwardingModule } from './modules/history-forwarding/history-forwarding.module.js';
import { ReaderModule } from './modules/reader/reader.module.js';
import { RecordsModule } from './modules/records/records.module.js';
import { ServerModule } from './modules/server/server.module.js';
import { AuthModule } from './shared/infrastructure/auth/auth.module.js';
import { validateEnv } from './shared/infrastructure/config/env.schema.js';
import { PrismaModule } from './shared/infrastructure/prisma/prisma.module.js';
import { TimeModule } from './shared/infrastructure/time/time.module.js';
import { DomainErrorFilter } from './shared/presentation/filters/domain-error.filter.js';
import { AccessGuard } from './shared/presentation/guards/access.guard.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    PrismaModule,
    TimeModule,
    AuthModule,
    HealthModule,
    ComputerModule,
    RecordsModule,
    AppDeliveryModule,
    ServerModule,
    HistoryForwardingModule,
    AssistantSkillsModule,
    BooksModule,
    ReaderModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AccessGuard },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
