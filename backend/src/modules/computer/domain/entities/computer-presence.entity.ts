export const PRESENCE_LIFETIME_SECONDS = 15;

export interface ComputerPresenceProps {
  name: string;
  lastSeenAt: Date;
  bootedAt: Date;
}

export class ComputerPresence {
  readonly name: string;
  readonly lastSeenAt: Date;
  readonly bootedAt: Date;

  constructor(props: ComputerPresenceProps) {
    this.name = props.name;
    this.lastSeenAt = props.lastSeenAt;
    this.bootedAt = props.bootedAt;
  }

  isOnlineAt(now: Date): boolean {
    return (
      now.getTime() - this.lastSeenAt.getTime() <
      PRESENCE_LIFETIME_SECONDS * 1000
    );
  }
}
