export interface InternalOrderStatusRecord {
  status: string;
  updatedAt: string;
  updatedBy: string;
}

export interface InternalOrderStatusStore {
  getMany(
    orderNumbers: string[],
  ): Promise<Record<string, InternalOrderStatusRecord>>;
  set(
    orderNumber: string,
    status: string,
    updatedBy: string,
  ): Promise<InternalOrderStatusRecord>;
}

export class InternalOrderStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InternalOrderStoreUnavailableError";
  }
}