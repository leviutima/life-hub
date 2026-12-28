import { Module } from '@nestjs/common';
import { ComputerModule } from '../computer/computer.module.js';
import { ForwardingSource } from './application/ports/forwarding-source.js';
import { HistoryReceiver } from './application/ports/history-receiver.js';
import { ForwardHistoryUseCase } from './application/use-cases/forward-history.use-case.js';
import { ForwardingLoop } from './infrastructure/forwarding-loop.js';
import { HttpHistoryReceiver } from './infrastructure/http-history-receiver.js';
import { PrismaForwardingSource } from './infrastructure/prisma-forwarding-source.js';

@Module({
  imports: [ComputerModule],
  providers: [
    { provide: ForwardingSource, useClass: PrismaForwardingSource },
    { provide: HistoryReceiver, useClass: HttpHistoryReceiver },
    ForwardHistoryUseCase,
    ForwardingLoop,
  ],
})
export class HistoryForwardingModule {}
