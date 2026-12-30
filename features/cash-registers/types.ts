export type CashRegisterStatus = "OPEN" | "CLOSED";

export interface CashRegisterSummary {
  cashSales: number;
  yapeSales: number;
  plinSales: number;
  bankTransferSales: number;
  posSales: number;
  totalSales: number;
  ordersCount: number;
  expectedCash: number;
  difference: number | null;
}

export interface CashRegister {
  id: string;
  openedById: string;
  closedById: string | null;
  openedAt: string;
  closedAt: string | null;
  openingAmount: number;
  actualCash: number | null;
  status: CashRegisterStatus;
  notes: string | null;
}

export interface CashRegisterDetail extends CashRegister {
  summary: CashRegisterSummary;
}

export interface CashRegisterQueryParams {
  page?: number;
  limit?: number;
  status?: CashRegisterStatus;
}

export interface OpenCashRegisterInput {
  openingAmount: number;
  notes?: string;
}

export interface CloseCashRegisterInput {
  actualCash: number;
  notes?: string;
}

export const CASH_STATUS_LABELS: Record<CashRegisterStatus, string> = {
  OPEN: "Abierta",
  CLOSED: "Cerrada",
};
