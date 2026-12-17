import {
  buildSchedule,
  IThreeYearRates,
  threeYearRates,
  valueAt,
} from './amortization';
import {
  ILoanState,
  IRefinanceCost,
  IRefinanceOffer,
  ISchedule,
  IScheduleRow,
  RefinanceCostKey,
  RefinanceKind,
  YearMonth,
} from './interfaces';
import { round2 } from '@utils';

/** The current plan takes the first chart color, which leaves seven for offers */
export const MAX_OFFERS = 7;

/** The costs that apply to each kind of offer, in the order they are shown */
export const OFFER_COSTS: Record<RefinanceKind, RefinanceCostKey[]> = {
  retention: ['retentionFee', 'fixedFees'],
  refinance: ['prepaymentPenalty', 'registrationFee', 'fixedFees'],
};

export const COST_LABELS: Record<RefinanceCostKey, string> = {
  prepaymentPenalty: 'Prepayment penalty',
  registrationFee: 'Mortgage registration fee',
  fixedFees: 'Fixed fees',
  retentionFee: 'Retention fee',
};

export const KIND_LABELS: Record<RefinanceKind, string> = {
  retention: 'Retention',
  refinance: 'Refinance',
};

export interface IOfferCostItem {
  key: RefinanceCostKey;
  amount: number;
  financed: boolean;
}

export interface IOfferCosts {
  items: IOfferCostItem[];
  /** Paid in cash at the switch */
  cash: number;
  /** Added to the new loan balance */
  financed: number;
  total: number;
}

/** The amount of each cost that applies to the offer, for a balance at the switch */
export const offerCosts = (
  offer: IRefinanceOffer,
  balance: number,
): IOfferCosts => {
  const amountOf = (cost: IRefinanceCost) =>
    round2(
      cost.basis === 'percent' ? (balance * cost.value) / 100 : cost.value,
    );
  const items = OFFER_COSTS[offer.kind]
    .map((key) => ({
      key,
      amount: amountOf(offer.costs[key]),
      financed: offer.costs[key].financed,
    }))
    .filter((item) => item.amount > 0);
  const sum = (financed: boolean) =>
    round2(
      items
        .filter((item) => item.financed === financed)
        .reduce((total, item) => total + item.amount, 0),
    );
  const cash = sum(false);
  const financed = sum(true);
  return { items, cash, financed, total: round2(cash + financed) };
};

/**
 * The loan from the switch on, as a new contract. Its installment 1 is due on
 * the switch month's due date. Its opening balance is the balance then plus
 * any financed costs, and its promotion holds the offer's rates. Actual extra
 * payments from the switch on carry over.
 */
export const offerLoan = (
  plan: ILoanState,
  offer: IRefinanceOffer,
  switchRow: IScheduleRow,
  financedCosts: number,
): ILoanState => {
  const from = offer.switchMonth;
  return {
    details: {
      ...plan.details,
      firstInstallmentNo: 1,
      firstInstallmentDate: switchRow.date,
      openingBalance: switchRow.openingBalance + financedCosts,
      totalInstallments: Math.max(
        1,
        plan.details.totalInstallments - switchRow.no + 1,
      ),
    },
    mrr:
      offer.kind === 'retention'
        ? structuredClone(plan.mrr)
        : [{ id: 'offer-mrr', from, value: offer.mrr }],
    mrrDiscount: [
      { id: 'offer-discount', from, value: offer.mrrDiscountAfter },
    ],
    installment: offer.installment
      ? [{ id: 'offer-installment', from, value: offer.installment }]
      : structuredClone(plan.installment),
    extraPayments: plan.extraPayments
      .filter(
        (extra) =>
          extra.kind === 'actual' &&
          (extra.frequency === 'once'
            ? extra.from >= from
            : !extra.to || extra.to >= from),
      )
      .map((extra) => ({ ...extra })),
    promotion: { enabled: true, years: structuredClone(offer.years) },
  };
};

export interface INetSavingsPoint {
  date: string;
  /** Interest saved so far minus every cost of switching */
  value: number;
}

export interface IOfferResult {
  offer: IRefinanceOffer;
  /** Why the offer can't be simulated, such as a switch month outside the schedule */
  error?: string;
  /** The current plan's row in the switch month */
  switchRow?: IScheduleRow;
  balanceAtSwitch: number;
  costs: IOfferCosts;
  /** The loan from the switch on, as a new contract */
  loan?: ILoanState;
  /** The current plan up to the switch, then the offer */
  schedule?: ISchedule;
  threeYear?: IThreeYearRates;
  interestSaved: number;
  /** Interest saved minus every cost, over the whole loan */
  netSavings: number;
  monthsSaved: number;
  /** The first due date on which the interest saved covers the costs */
  breakEven?: string;
  payoff?: string;
  netSavingsSeries: INetSavingsPoint[];
}

const totals = (rows: IScheduleRow[], paidOff: boolean): ISchedule => {
  const sum = (pick: (row: IScheduleRow) => number) =>
    round2(rows.reduce((total, row) => total + pick(row), 0));
  return {
    rows,
    totalInterest: sum((row) => row.interest),
    totalPrincipal: sum((row) => row.principal),
    totalExtra: sum((row) => row.extraPayment),
    totalPaid: sum((row) => row.payment + row.extraPayment),
    paidOff,
  };
};

/**
 * Compares an offer with the current plan's schedule (`baseline`, without
 * simulated extra payments). Net savings after each installment are the
 * interest saved so far minus every cost, cash or financed. The loan repays the
 * financed part, and the offer's interest includes the interest on it.
 */
export const simulateOffer = (
  plan: ILoanState,
  baseline: ISchedule,
  offer: IRefinanceOffer,
): IOfferResult => {
  const index = baseline.rows.findIndex(
    (row) => row.month === offer.switchMonth,
  );
  const empty = {
    offer,
    balanceAtSwitch: 0,
    costs: { items: [], cash: 0, financed: 0, total: 0 },
    interestSaved: 0,
    netSavings: 0,
    monthsSaved: 0,
    netSavingsSeries: [],
  };
  if (index < 0) {
    const first = baseline.rows[0]?.month;
    const last = baseline.rows.at(-1)?.month;
    return {
      ...empty,
      error:
        first && last
          ? `The switch month must be an installment month of the current plan, ${first} to ${last}.`
          : 'The current plan has no installments to switch.',
    };
  }

  const switchRow = baseline.rows[index];
  const costs = offerCosts(offer, switchRow.openingBalance);
  const loan = offerLoan(plan, offer, switchRow, costs.financed);
  const after = buildSchedule(loan, { includeSimulated: false });
  // Keep the contract's installment numbers going after the switch
  const rows = [
    ...baseline.rows.slice(0, index),
    ...after.rows.map((row) => ({ ...row, no: switchRow.no + row.no - 1 })),
  ];
  const schedule = totals(rows, after.paidOff);

  const netSavingsSeries: INetSavingsPoint[] = [];
  let baselineInterest = 0;
  let offerInterest = 0;
  const length = Math.max(baseline.rows.length - index, after.rows.length);
  for (let k = 0; k < length; k++) {
    const baselineRow = baseline.rows[index + k];
    const offerRow = after.rows[k];
    baselineInterest += baselineRow?.interest ?? 0;
    offerInterest += offerRow?.interest ?? 0;
    netSavingsSeries.push({
      date: (offerRow ?? baselineRow).date,
      value: round2(baselineInterest - offerInterest - costs.total),
    });
  }

  const interestSaved = round2(baseline.totalInterest - schedule.totalInterest);
  return {
    offer,
    switchRow,
    balanceAtSwitch: switchRow.openingBalance,
    costs,
    loan,
    schedule,
    threeYear: threeYearRates(loan),
    interestSaved,
    netSavings: round2(interestSaved - costs.total),
    monthsSaved: baseline.rows.length - schedule.rows.length,
    breakEven: netSavingsSeries.find((point) => point.value >= 0)?.date,
    payoff: schedule.paidOff ? schedule.rows.at(-1)?.date : undefined,
    netSavingsSeries,
  };
};

/**
 * A new offer of the given kind: it switches at the first installment after
 * `today` (or the last one), at the plan's MRR and discount then. A refinance
 * within the first 3 contract years starts with a 3% prepayment penalty.
 */
export const newOffer = (
  plan: ILoanState,
  baseline: ISchedule,
  kind: RefinanceKind,
  today: string,
  name: string,
): Omit<IRefinanceOffer, 'id'> => {
  const month: YearMonth = today.slice(0, 7);
  const row =
    baseline.rows.find((r) => r.month > month) ?? baseline.rows.at(-1);
  const switchMonth = row?.month ?? month;
  const discount = valueAt(plan.mrrDiscount, switchMonth);
  const cost = (
    basis: IRefinanceCost['basis'],
    value: number,
  ): IRefinanceCost => ({ basis, value, financed: false });
  return {
    name,
    kind,
    switchMonth,
    mrr: valueAt(plan.mrr, switchMonth),
    years: [
      { kind: 'mrrDiscount', value: discount },
      { kind: 'mrrDiscount', value: discount },
      { kind: 'mrrDiscount', value: discount },
    ],
    mrrDiscountAfter: discount,
    costs: {
      prepaymentPenalty: cost('percent', row && row.no <= 36 ? 3 : 0),
      registrationFee: cost('percent', 1),
      fixedFees: cost('amount', 0),
      retentionFee: cost('amount', 0),
    },
    enabled: true,
  };
};

/** The settings of a new plan that starts at the offer's switch */
export const offerToPlan = (
  plan: ILoanState,
  result: IOfferResult,
): ILoanState | undefined =>
  result.loan && {
    ...structuredClone(result.loan),
    details: {
      ...result.loan.details,
      name: `${plan.details.name} → ${result.offer.name}`,
      openingBalance: round2(result.loan.details.openingBalance),
    },
    refinanceOffers: [],
  };
