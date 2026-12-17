/** A calendar month as `YYYY-MM`. Months compare correctly as strings. */
export type YearMonth = string;

/** A value, either a rate in percent or an amount, that applies from `from` onwards */
export interface ITimelineEntry {
  id: string;
  from: YearMonth;
  value: number;
}

export type TimelineKey = 'mrr' | 'mrrDiscount' | 'installment';

export type ExtraPaymentFrequency = 'once' | 'monthly';

/**
 * `actual` extra payments are part of the plan and always counted.
 * `simulated` ones only count in the simulation, while `enabled`.
 */
export type ExtraPaymentKind = 'actual' | 'simulated';

export interface IExtraPayment {
  id: string;
  kind: ExtraPaymentKind;
  frequency: ExtraPaymentFrequency;
  /** The month of a one-off payment, or the first month of a monthly one */
  from: YearMonth;
  /** The last month of a monthly payment. Missing means it never ends. */
  to?: YearMonth;
  amount: number;
  note?: string;
  enabled: boolean;
}

export interface ILoanDetails {
  name: string;
  /** ISO 4217 code used to format amounts */
  currency: string;
  /** The installment number tracking starts at (1 for a new loan) */
  firstInstallmentNo: number;
  /** Due date of that installment as `YYYY-MM-DD`. Later ones fall on the same day each month. */
  firstInstallmentDate: string;
  /** Principal outstanding before that installment */
  openingBalance: number;
  /** Number of installments in the loan contract */
  totalInstallments: number;
}

/** Whether a promotion year uses a fixed rate or MRR minus a discount */
export type PromotionRateKind = 'fixed' | 'mrrDiscount';

export interface IPromotionYear {
  kind: PromotionRateKind;
  /** The fixed rate, or the discount off MRR, in percent */
  value: number;
}

/**
 * A promotional rate for each of the first 3 years of the contract
 * (installments 1–12, 13–24, 25–36). While on, it replaces the MRR discount
 * timeline for those installments.
 */
export interface ILoanPromotion {
  enabled: boolean;
  years: [IPromotionYear, IPromotionYear, IPromotionYear];
}

export interface ILoanState {
  details: ILoanDetails;
  mrr: ITimelineEntry[];
  mrrDiscount: ITimelineEntry[];
  installment: ITimelineEntry[];
  extraPayments: IExtraPayment[];
  /** Missing in plans made before promotions existed */
  promotion?: ILoanPromotion;
  /** Refinance and retention offers to compare. Missing in older plans. */
  refinanceOffers?: IRefinanceOffer[];
}

export interface IScheduleRow {
  no: number;
  /** Due date as `YYYY-MM-DD` */
  date: string;
  month: YearMonth;
  openingBalance: number;
  extraPayment: number;
  mrr: number;
  /** The discount off MRR. For a fixed promotion rate, it is MRR minus that rate. */
  mrrDiscount: number;
  /** Annual interest rate in percent, which is MRR minus the discount */
  rate: number;
  /** 1, 2 or 3 when the rate comes from that promotion year */
  promotionYear?: number;
  /** The regular installment paid */
  payment: number;
  interest: number;
  /** Principal repaid: payment minus interest plus the extra payment */
  principal: number;
  closingBalance: number;
}

export interface ISchedule {
  rows: IScheduleRow[];
  totalInterest: number;
  totalPrincipal: number;
  totalExtra: number;
  totalPaid: number;
  /** False when the installment never covers the interest, or runs too long */
  paidOff: boolean;
}

/** One loan, or one scenario of a loan, with all its settings */
export interface ILoanPlan extends ILoanState {
  id: string;
}

export interface ILoanTrackerState {
  plans: ILoanPlan[];
  activePlanId: string;
}

/** `retention` re-prices the loan at the same bank; `refinance` moves it to a new bank */
export type RefinanceKind = 'retention' | 'refinance';

export type RefinanceCostKey =
  'prepaymentPenalty' | 'registrationFee' | 'fixedFees' | 'retentionFee';

export interface IRefinanceCost {
  /** `percent` is a share of the balance at the switch */
  basis: 'percent' | 'amount';
  value: number;
  /** Added to the new loan balance instead of paid in cash */
  financed: boolean;
}

/**
 * An offer to re-price or move the loan from `switchMonth`. It starts a new
 * contract there, so promotion years count from its first installment.
 */
export interface IRefinanceOffer {
  id: string;
  name: string;
  kind: RefinanceKind;
  /** The first installment under the offer */
  switchMonth: YearMonth;
  /** The new bank's MRR. A retention offer follows the plan's MRR timeline. */
  mrr: number;
  /** Rates of the offer's first 3 years */
  years: [IPromotionYear, IPromotionYear, IPromotionYear];
  /** The discount off MRR after the promotion years */
  mrrDiscountAfter: number;
  /** Replaces the plan's installment. Missing keeps the current one. */
  installment?: number;
  costs: Record<RefinanceCostKey, IRefinanceCost>;
  /** Whether the comparison shows the offer */
  enabled: boolean;
}
