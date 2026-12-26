export interface Principal {
  subject: string;
  clientId: string;
  roles: readonly string[];
}
