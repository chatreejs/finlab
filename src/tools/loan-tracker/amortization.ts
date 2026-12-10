import dayjs from 'dayjs';

import {
  IExtraPayment,
  ILoanState,
  ISchedule,
  IScheduleRow,
  ITimelineEntry,
  YearMonth,
} from './interfaces';
import { round2 } from '@utils';

/** No loan runs this long; stops a schedule whose payment is too small */
export const MAX_SCHEDULE_MONTHS = 1200;

export interface IScheduleOptions {
  /** Count enabled simulated extra payments too */
  includeSimulated: boolean;
  /** More extra payments to count, such as a goal being searched for */
  additionalExtras?: IExtraPayment[];
}

export const toYearMonth = (date: string | dayjs.Dayjs): YearMonth =>
  dayjs(date).format('YYYY-MM');

/**
 * The value in effect in `month`, which is the latest entry starting on or
 * before it. Before the first entry, the first entry's value applies.
 */
export const valueAt = (
  timeline: ITimelineEntry[],
  month: YearMonth,
): number => {
  if (timeline.length === 0) return 0;
  const sorted = [...timeline].sort((a, b) => a.from.localeCompare(b.from));
  let value = sorted[0].value;
  for (const entry of sorted) {
    if (entry.from > month) break;
    value = entry.value;
  }
  return value;
};

export const isExtraPaymentInMonth = (
  extra: IExtraPayment,
  month: YearMonth,
): boolean => {
  if (extra.frequency === 'once') return extra.from === month;
  return extra.from <= month && (!extra.to || month <= extra.to);
};

export const isExtraPaymentCounted = (
  extra: IExtraPayment,
  includeSimulated: boolean,
): boolean => extra.kind === 'actual' || (includeSimulated && extra.enabled);

export const extraPaymentInMonth = (
  extras: IExtraPayment[],
  month: YearMonth,
): number =>
  extras
    .filter((extra) => isExtraPaymentInMonth(extra, month))
    .reduce((sum, extra) => sum + extra.amount, 0);

/** Promotions cover the first 3 years of the contract */
export const PROMOTION_YEARS = 3;

/** Drops float noise such as 7.4 - 3.45 = 3.9500000000000006 */
const roundRate = (rate: number) => Math.round(rate * 10000) / 10000;

export interface IRateParts {
  mrr: number;
  mrrDiscount: number;
  rate: number;
  promotionYear?: number;
}

/**
 * The rate of contract installment `no`, due in `month`. During the first 3
 * years it comes from the promotion when that is on. Otherwise it is MRR
 * minus the discount.
 */
export const rateFor = (
  loan: ILoanState,
  no: number,
  month: YearMonth,
): IRateParts => {
  const mrr = valueAt(loan.mrr, month);
  const year = Math.ceil(no / 12);
  const promotion = loan.promotion?.enabled
    ? loan.promotion.years[year - 1]
    : undefined;
  if (promotion && year >= 1 && year <= PROMOTION_YEARS) {
    const rate =
      promotion.kind === 'fixed'
        ? promotion.value
        : Math.max(0, roundRate(mrr - promotion.value));
    return {
      mrr,
      mrrDiscount: roundRate(mrr - rate),
      rate,
      promotionYear: year,
    };
  }
  const mrrDiscount = valueAt(loan.mrrDiscount, month);
  return {
    mrr,
    mrrDiscount,
    rate: Math.max(0, roundRate(mrr - mrrDiscount)),
  };
};

export interface IThreeYearRates {
  /** The average rate of each of the first 3 contract years */
  years: number[];
  /** The average over all 36 installments */
  average: number;
}

/**
 * The average rate of the first 3 contract years, month by month, the way
 * banks quote a promotion ("3-year average rate"). Installments before the
 * tracked start date use the earliest MRR on record.
 */
export const threeYearRates = (loan: ILoanState): IThreeYearRates => {
  const { firstInstallmentNo, firstInstallmentDate } = loan.details;
  const firstDate = dayjs(firstInstallmentDate);
  const years = Array.from({ length: PROMOTION_YEARS }, (_, y) => {
    let total = 0;
    for (let m = 1; m <= 12; m++) {
      const no = y * 12 + m;
      const month = toYearMonth(
        firstDate.add(no - firstInstallmentNo, 'month'),
      );
      total += rateFor(loan, no, month).rate;
    }
    return roundRate(total / 12);
  });
  return {
    years,
    average: roundRate(
      years.reduce((sum, rate) => sum + rate, 0) / years.length,
    ),
  };
};

/**
 * The monthly schedule from the first tracked installment until the loan is
 * paid off. Interest each month is the opening balance × annual rate / 12 at
 * full precision. The month's extra payment goes to principal in full and the
 * regular installment stays the same, so the term gets shorter.
 */
export const buildSchedule = (
  loan: ILoanState,
  options: IScheduleOptions,
): ISchedule => {
  const { details } = loan;
  const extras = [
    ...loan.extraPayments.filter((extra) =>
      isExtraPaymentCounted(extra, options.includeSimulated),
    ),
    ...(options.additionalExtras ?? []),
  ];
  const firstDate = dayjs(details.firstInstallmentDate);
  const rows: IScheduleRow[] = [];
  let balance = details.openingBalance;
  let paidOff = balance <= 0;

  for (let i = 0; i < MAX_SCHEDULE_MONTHS && !paidOff; i++) {
    const date = firstDate.add(i, 'month');
    const month = toYearMonth(date);
    const { mrr, mrrDiscount, rate, promotionYear } = rateFor(
      loan,
      details.firstInstallmentNo + i,
      month,
    );
    const interest = (balance * rate) / 1200;
    const extraPayment = Math.min(extraPaymentInMonth(extras, month), balance);
    const payment = Math.min(
      valueAt(loan.installment, month),
      balance - extraPayment + interest,
    );
    const principal = payment - interest + extraPayment;
    // Below a cent counts as paid off
    const closingBalance =
      balance - principal < 0.005 ? 0 : balance - principal;

    rows.push({
      no: details.firstInstallmentNo + i,
      date: date.format('YYYY-MM-DD'),
      month,
      openingBalance: balance,
      extraPayment,
      mrr,
      mrrDiscount,
      rate,
      ...(promotionYear && { promotionYear }),
      payment,
      interest,
      principal,
      closingBalance,
    });
    balance = closingBalance;
    paidOff = balance <= 0;
  }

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

export interface IScheduleProgress {
  /** The last installment due on or before the given day, if any */
  current?: IScheduleRow;
  next?: IScheduleRow;
  balance: number;
  interestPaid: number;
  principalPaid: number;
  installmentsPaid: number;
  installmentsLeft: number;
}

/** Where the loan stands on `today`, by due date */
export const progressAt = (
  schedule: ISchedule,
  openingBalance: number,
  today: string,
): IScheduleProgress => {
  const past = schedule.rows.filter((row) => row.date <= today);
  const current = past.at(-1);
  return {
    current,
    next: schedule.rows[past.length],
    balance: current ? current.closingBalance : round2(openingBalance),
    interestPaid: round2(past.reduce((s, row) => s + row.interest, 0)),
    principalPaid: round2(past.reduce((s, row) => s + row.principal, 0)),
    installmentsPaid: past.length,
    installmentsLeft: schedule.rows.length - past.length,
  };
};

export interface IScheduleComparison {
  interestSaved: number;
  monthsSaved: number;
  baselinePayoff?: string;
  simulatedPayoff?: string;
}

export const compareSchedules = (
  baseline: ISchedule,
  simulated: ISchedule,
): IScheduleComparison => ({
  interestSaved: round2(baseline.totalInterest - simulated.totalInterest),
  monthsSaved: baseline.rows.length - simulated.rows.length,
  baselinePayoff: baseline.paidOff ? baseline.rows.at(-1)?.date : undefined,
  simulatedPayoff: simulated.paidOff ? simulated.rows.at(-1)?.date : undefined,
});

/**
 * The smallest monthly extra payment, from `from` on, that pays the loan off
 * by `target` on top of the current simulation. Undefined when the goal is
 * already met, or when no amount up to the balance reaches it.
 */
export const requiredMonthlyExtra = (
  loan: ILoanState,
  from: YearMonth,
  target: YearMonth,
): number | undefined => {
  const paysOffBy = (amount: number) => {
    const schedule = buildSchedule(loan, {
      includeSimulated: true,
      additionalExtras: [
        {
          id: 'goal',
          kind: 'simulated',
          frequency: 'monthly',
          from,
          amount,
          enabled: true,
        },
      ],
    });
    const last = schedule.rows.at(-1);
    return schedule.paidOff && !!last && last.month <= target;
  };

  if (target < from || paysOffBy(0)) return undefined;
  let high = loan.details.openingBalance;
  if (!paysOffBy(high)) return undefined;
  let low = 0;
  // Search in whole currency units
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (paysOffBy(mid)) high = mid;
    else low = mid;
  }
  return high;
};

/**
 * The fixed monthly installment that repays `principal` over `months` at an
 * annual rate in percent, rounded up to whole currency units.
 */
export const annuityPayment = (
  principal: number,
  ratePercent: number,
  months: number,
): number => {
  if (principal <= 0 || months <= 0) return 0;
  const r = ratePercent / 1200;
  const payment =
    r === 0 ? principal / months : (principal * r) / (1 - (1 + r) ** -months);
  return Math.ceil(payment);
};
