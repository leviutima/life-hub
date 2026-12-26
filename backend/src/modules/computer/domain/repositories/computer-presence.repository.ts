import type {
  ComputerPresence,
  ComputerPresenceProps,
} from '../entities/computer-presence.entity.js';

export abstract class ComputerPresenceRepository {
  abstract find(): Promise<ComputerPresence | null>;
  abstract save(presence: ComputerPresenceProps): Promise<void>;
}
