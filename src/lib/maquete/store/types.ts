import type { MaqueteStatus } from "@/types/orders";

export interface MaqueteStatusRecord {
  status: MaqueteStatus;
  updatedAt: string;
  updatedBy: string;
}

export interface MaqueteStatusStore {
  getMany(orderNumbers: string[]): Promise<Record<string, MaqueteStatusRecord>>;
  set(
    orderNumber: string,
    status: MaqueteStatus,
    updatedBy: string,
  ): Promise<MaqueteStatusRecord>;
}

export class MaqueteStoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MaqueteStoreUnavailableError";
  }
}