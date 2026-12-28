export class RequestUnfinishedError extends Error {
  constructor() {
    super('This request was received before and its result is not known');
    this.name = new.target.name;
  }
}
