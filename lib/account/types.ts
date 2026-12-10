export interface AccountCheckSummary {
  id: string;
  status: string;
  createdAt: string;
  receivedOn: string;
  periodStart: string | null;
  periodEnd: string | null;
  totalCostEur: number | null;
  balanceEur: number | null;
  potentialSavingEur: number;
  likelyErrorCount: number;
  checkCount: number;
  letterCount: number;
  outcomeStatus: string | null;
}
