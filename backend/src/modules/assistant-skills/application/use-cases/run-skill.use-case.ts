import { Injectable } from '@nestjs/common';
import { Clock } from '../../../../shared/application/time/clock.js';
import { GetComputerUseCase } from '../../../computer/application/use-cases/get-computer.use-case.js';
import { RequestPowerCommandUseCase } from '../../../computer/application/use-cases/request-power-command.use-case.js';
import {
  CommandInProgressError,
  ComputerAlreadyOnError,
  ComputerOfflineError,
} from '../../../computer/domain/errors/power-command.errors.js';
import { PowerAction } from '../../../computer/domain/power-action.js';
import { write } from '../../../records/application/record-writer.js';
import { RecordRepository } from '../../../records/domain/repositories/record.repository.js';
import { GetServerUseCase } from '../../../server/application/use-cases/get-server.use-case.js';
import { MeasurementRepository } from '../../../server/domain/repositories/measurement.repository.js';
import { type Book, BOOK_KINDS, bookOf } from '../../domain/book.js';
import { showDay, showWhatIsLeft } from '../../domain/day-skills.js';
import { RequestUnfinishedError } from '../../domain/errors.js';
import { changeGoal, showGoals } from '../../domain/goal-skills.js';
import { createHabit } from '../../domain/habit-skills.js';
import {
  showApplication,
  showBackup,
  showServer,
} from '../../domain/server-skills.js';
import type {
  SkillCall,
  SkillOutcome,
  SkillResult,
} from '../../domain/skill.js';
import { definitionOf, type SkillName } from '../../domain/skills.js';
import {
  checkHabit,
  completeTask,
  createTask,
  editTask,
  postponeTasks,
  removeTask,
} from '../../domain/task-skills.js';
import {
  SkillRequestRepository,
  type UndoableChange,
} from '../skill-request.repository.js';

const HISTORY_MS = 24 * 3_600_000;

interface Done {
  result: SkillResult;
  changes: UndoableChange[];
}

@Injectable()
export class RunSkillUseCase {
  constructor(
    private readonly records: RecordRepository,
    private readonly requests: SkillRequestRepository,
    private readonly getServer: GetServerUseCase,
    private readonly measurements: MeasurementRepository,
    private readonly getComputer: GetComputerUseCase,
    private readonly requestPower: RequestPowerCommandUseCase,
    private readonly clock: Clock,
  ) {}

  async execute(
    owner: string,
    name: SkillName,
    call: SkillCall,
  ): Promise<SkillResult> {
    const definition = definitionOf(name)!;
    if (definition.risk === 'read') {
      return (await this.run(owner, name, call)).result;
    }
    if (definition.risk === 'confirm' && !call.confirmed) {
      return { situation: definition.asks ?? 'confirmar_acao', confirm: true };
    }
    const { requestId } = call;
    if (!(await this.requests.claim(requestId, name, this.clock.now()))) {
      const earlier = await this.requests.find(requestId);
      if (!earlier?.result) {
        throw new RequestUnfinishedError();
      }
      return earlier.result;
    }
    const { result, changes } = await this.run(owner, name, call);
    const answered = { ...result, undo: changes.length > 0 };
    await this.requests.finish(requestId, answered, changes);
    return answered;
  }

  private async run(
    owner: string,
    name: SkillName,
    call: SkillCall,
  ): Promise<Done> {
    const now = this.clock.now();
    const withBook = (work: (book: Book) => SkillOutcome) =>
      this.withBook(owner, now, work);
    switch (name) {
      case 'day.show':
        return withBook((book) => showDay(book, call));
      case 'day.left':
        return withBook((book) => showWhatIsLeft(book, call));
      case 'task.create':
        return withBook(() => createTask(call, now));
      case 'task.complete':
        return withBook((book) => completeTask(book, call, now));
      case 'task.postpone':
        return withBook((book) => postponeTasks(book, call));
      case 'task.edit':
        return withBook((book) => editTask(book, call));
      case 'task.remove':
        return withBook((book) => removeTask(book, call));
      case 'habit.create':
        return withBook((book) => createHabit(book, call, now));
      case 'goal.add':
        return withBook((book) => changeGoal(book, call, 'add'));
      case 'goal.set':
        return withBook((book) => changeGoal(book, call, 'set'));
      case 'habit.check':
        return withBook((book) => checkHabit(book, call, now));
      case 'goal.show':
        return withBook((book) => showGoals(book, call));
      case 'server.show':
        return done(showServer(await this.getServer.execute()));
      case 'application.show':
        return done(
          showApplication(
            await this.getServer.execute(),
            await this.measurements.since(new Date(now.getTime() - HISTORY_MS)),
            call,
          ),
        );
      case 'backup.show':
        return done(showBackup(await this.getServer.execute(), now));
      case 'computer.show':
        return done(await this.showComputer());
      case 'computer.on':
        return done(
          await this.power(owner, PowerAction.WAKE, 'ligando_computador'),
        );
      case 'computer.off':
        return done(
          await this.power(
            owner,
            PowerAction.SHUTDOWN,
            'desligando_computador',
          ),
        );
      case 'computer.restart':
        return done(
          await this.power(
            owner,
            PowerAction.RESTART,
            'reiniciando_computador',
          ),
        );
    }
  }

  private withBook(
    owner: string,
    now: Date,
    work: (book: Book) => SkillOutcome,
  ): Promise<Done> {
    return this.records.exclusively(owner, async (records) => {
      const { result, writes = [] } = work(
        bookOf(await records.existing(BOOK_KINDS)),
      );
      const written = writes.length ? await write(records, writes, now) : [];
      return {
        result,
        changes: written.map(({ before, after }) => ({
          kind: after.kind,
          id: after.id,
          data: before?.data ?? null,
          writtenAt: after.editedAt.toISOString(),
        })),
      };
    });
  }

  private async showComputer(): Promise<SkillOutcome> {
    const { presence, online } = await this.getComputer.execute();
    if (!presence) {
      return { result: { situation: 'computador_desconhecido' } };
    }
    return {
      result: online
        ? {
            situation: 'computador_ligado',
            values: { hora: presence.bootedAt.toISOString() },
          }
        : {
            situation: 'computador_desligado',
            values: { hora: presence.lastSeenAt.toISOString() },
          },
    };
  }

  private async power(
    requestedBy: string,
    action: PowerAction,
    situation: string,
  ): Promise<SkillOutcome> {
    try {
      await this.requestPower.execute({ action, requestedBy });
      return { result: { situation } };
    } catch (error) {
      if (error instanceof ComputerAlreadyOnError) {
        return { result: { situation: 'computador_ja_ligado' } };
      }
      if (error instanceof ComputerOfflineError) {
        return { result: { situation: 'computador_ja_desligado' } };
      }
      if (error instanceof CommandInProgressError) {
        return { result: { situation: 'comando_em_andamento' } };
      }
      throw error;
    }
  }
}

const done = ({ result }: SkillOutcome): Done => ({ result, changes: [] });
