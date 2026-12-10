import { describe, expect, it } from 'vitest';

import { SAMPLE_LOAN } from './sample-loan';
import { ILoanState } from './interfaces';
import {
  buildSchedule,
  annuityPayment,
  compareSchedules,
  progressAt,
  rateFor,
  requiredMonthlyExtra,
  threeYearRates,
  valueAt,
} from './amortization';

const actualOnly = { includeSimulated: false };

describe('buildSchedule', () => {
  // Rows copied from the bank spreadsheet the app replaces
  const rows = buildSchedule(SAMPLE_LOAN, actualOnly).rows;
  const row = (no: number) => rows.find((r) => r.no === no)!;
  /**
   * The sheet keeps full precision between rows and shows cents, and the
   * opening balance here is the shown value, so allow one cent.
   */
  const expectRow = (no: number, expected: Record<string, number | string>) => {
    const actual = row(no) as unknown as Record<string, number | string>;
    for (const [key, value] of Object.entries(expected)) {
      if (typeof value === 'number') {
        expect(Math.abs((actual[key] as number) - value), key).toBeLessThan(
          0.0101,
        );
      } else {
        expect(actual[key], key).toBe(value);
      }
    }
  };

  it('matches the spreadsheet before any extra payment', () => {
    expectRow(30, {
      date: '2023-12-05',
      rate: 4.55,
      payment: 16400,
      interest: 12121.27,
      principal: 4278.73,
      closingBalance: 3192540.33,
    });
    expectRow(37, {
      openingBalance: 3166525.11,
      rate: 5.65,
      payment: 18200,
      interest: 14909.06,
      principal: 3290.94,
    });
  });

  it('charges interest on the balance before the extra payment', () => {
    expectRow(38, {
      openingBalance: 3163234.16,
      extraPayment: 301000,
      rate: 3.95,
      interest: 10412.31,
      principal: 308787.69,
      closingBalance: 2854446.47,
    });
  });

  it('adds up a monthly and a one-off extra in the same month', () => {
    expectRow(45, {
      extraPayment: 111000,
      rate: 3.825,
      interest: 8712.95,
      principal: 120487.05,
      closingBalance: 2612986.68,
    });
    expectRow(46, { extraPayment: 11000 });
    expectRow(47, { extraPayment: 0 });
  });

  it('follows MRR changes', () => {
    expectRow(48, { mrr: 7.12, rate: 3.67 });
    expectRow(56, {
      date: '2026-02-05',
      mrr: 6.77,
      rate: 3.32,
      interest: 6904.39,
      principal: 11295.61,
      closingBalance: 2484267.45,
    });
  });

  it('ends with a smaller last installment that clears the balance', () => {
    const schedule = buildSchedule(SAMPLE_LOAN, actualOnly);
    const last = schedule.rows.at(-1)!;
    expect(schedule.paidOff).toBe(true);
    expect(last.closingBalance).toBe(0);
    expect(last.payment).toBeLessThanOrEqual(18200);
  });

  it('stops when the installment never covers the interest', () => {
    const loan: ILoanState = {
      ...SAMPLE_LOAN,
      installment: [{ id: 'i', from: '2023-12', value: 100 }],
    };
    const schedule = buildSchedule(loan, actualOnly);
    expect(schedule.paidOff).toBe(false);
    expect(schedule.rows).toHaveLength(1200);
  });
});

describe('simulation', () => {
  const baseline = buildSchedule(SAMPLE_LOAN, actualOnly);
  const simulated = buildSchedule(SAMPLE_LOAN, { includeSimulated: true });

  it('saves interest and months with simulated extra payments', () => {
    const comparison = compareSchedules(baseline, simulated);
    expect(comparison.interestSaved).toBeGreaterThan(0);
    expect(comparison.monthsSaved).toBeGreaterThan(0);
  });

  it('ignores disabled simulated extra payments', () => {
    const loan: ILoanState = {
      ...SAMPLE_LOAN,
      extraPayments: SAMPLE_LOAN.extraPayments.map((e) => ({
        ...e,
        enabled: false,
      })),
    };
    expect(buildSchedule(loan, { includeSimulated: true })).toEqual(baseline);
  });

  it('finds the monthly extra that reaches a payoff goal', () => {
    const loan: ILoanState = {
      ...SAMPLE_LOAN,
      extraPayments: SAMPLE_LOAN.extraPayments.filter(
        (e) => e.kind === 'actual',
      ),
    };
    expect(baseline.rows.at(-1)!.month > '2035-12').toBe(true);
    const amount = requiredMonthlyExtra(loan, '2027-01', '2035-12')!;
    expect(amount).toBeGreaterThan(0);
    const withGoal = (value: number) =>
      buildSchedule(loan, {
        includeSimulated: true,
        additionalExtras: [
          {
            id: 'g',
            kind: 'simulated',
            frequency: 'monthly',
            from: '2027-01',
            amount: value,
            enabled: true,
          },
        ],
      }).rows.at(-1)!.month;
    expect(withGoal(amount) <= '2035-12').toBe(true);
    expect(withGoal(amount - 1) > '2035-12').toBe(true);
    // Already met, or out of reach
    expect(requiredMonthlyExtra(loan, '2027-01', '2099-12')).toBeUndefined();
    expect(requiredMonthlyExtra(loan, '2027-01', '2026-12')).toBeUndefined();
  });
});

describe('valueAt', () => {
  const timeline = [
    { id: 'b', from: '2024-06', value: 2 },
    { id: 'a', from: '2024-01', value: 1 },
  ];
  it('takes the latest entry on or before the month', () => {
    expect(valueAt(timeline, '2023-01')).toBe(1);
    expect(valueAt(timeline, '2024-05')).toBe(1);
    expect(valueAt(timeline, '2024-06')).toBe(2);
    expect(valueAt([], '2024-06')).toBe(0);
  });
});

describe('progressAt', () => {
  it('reports the balance after the last installment due', () => {
    const schedule = buildSchedule(SAMPLE_LOAN, actualOnly);
    const progress = progressAt(schedule, 3196819.06, '2023-12-31');
    expect(progress.balance).toBeCloseTo(3192540.33, 2);
    expect(progress.installmentsPaid).toBe(1);
    expect(progress.next?.no).toBe(31);
    expect(progressAt(schedule, 3196819.06, '2023-01-01').balance).toBe(
      3196819.06,
    );
  });
});

describe('annuityPayment', () => {
  it('pays the loan off in the given number of months', () => {
    const payment = annuityPayment(3_000_000, 4, 360);
    expect(payment).toBe(14323);
    const loan: ILoanState = {
      ...SAMPLE_LOAN,
      details: { ...SAMPLE_LOAN.details, openingBalance: 3_000_000 },
      mrr: [{ id: 'm', from: '2000-01', value: 4 }],
      mrrDiscount: [],
      installment: [{ id: 'i', from: '2000-01', value: payment }],
      extraPayments: [],
    };
    expect(buildSchedule(loan, { includeSimulated: false }).rows).toHaveLength(
      360,
    );
  });

  it('splits evenly at 0% and is 0 for nothing to repay', () => {
    expect(annuityPayment(1200, 0, 12)).toBe(100);
    expect(annuityPayment(0, 4, 12)).toBe(0);
  });
});

describe('promotion', () => {
  // A new loan: installment 1 in Jan 2025, MRR 7% then 6.5% from Jul 2026
  const newLoan: ILoanState = {
    details: {
      name: 'New',
      currency: 'THB',
      firstInstallmentNo: 1,
      firstInstallmentDate: '2025-01-05',
      openingBalance: 3_000_000,
      totalInstallments: 360,
    },
    mrr: [
      { id: 'm1', from: '2025-01', value: 7 },
      { id: 'm2', from: '2026-07', value: 6.5 },
    ],
    mrrDiscount: [{ id: 'd', from: '2025-01', value: 1.5 }],
    installment: [{ id: 'i', from: '2025-01', value: 15000 }],
    extraPayments: [],
    promotion: {
      enabled: true,
      years: [
        { kind: 'fixed', value: 2.5 },
        { kind: 'mrrDiscount', value: 3.5 },
        { kind: 'mrrDiscount', value: 3 },
      ],
    },
  };

  it('uses each promotion year for installments 1 to 36', () => {
    const rows = buildSchedule(newLoan, { includeSimulated: false }).rows;
    expect(rows[0]).toMatchObject({ rate: 2.5, promotionYear: 1 });
    expect(rows[0].mrrDiscount).toBe(4.5);
    expect(rows[11]).toMatchObject({ no: 12, rate: 2.5, promotionYear: 1 });
    expect(rows[12]).toMatchObject({ no: 13, rate: 3.5, promotionYear: 2 });
    // MRR drops in Jul 2026, installment 19
    expect(rows[18]).toMatchObject({ no: 19, rate: 3, promotionYear: 2 });
    expect(rows[24]).toMatchObject({ no: 25, rate: 3.5, promotionYear: 3 });
    // After the promotion, the discount timeline applies again
    expect(rows[36].promotionYear).toBeUndefined();
    expect(rows[36]).toMatchObject({ no: 37, rate: 5 });
    expect(rows[0].interest).toBeCloseTo((3_000_000 * 2.5) / 1200, 8);
  });

  it('averages the first 3 years month by month', () => {
    const { years, average } = threeYearRates(newLoan);
    expect(years).toEqual([2.5, 3.25, 3.5]);
    expect(average).toBeCloseTo((2.5 + 3.25 + 3.5) / 3, 4);
  });

  it('is ignored when off, and averages the timeline instead', () => {
    const off: ILoanState = {
      ...newLoan,
      promotion: { ...newLoan.promotion!, enabled: false },
    };
    expect(rateFor(off, 1, '2025-01')).toEqual({
      mrr: 7,
      mrrDiscount: 1.5,
      rate: 5.5,
    });
    expect(threeYearRates(off).years).toEqual([5.5, 5.25, 5]);
  });

  it('counts years by contract installment, not from the tracked start', () => {
    // Tracking from installment 30: only 30 to 36 are in year 3
    const midway: ILoanState = {
      ...newLoan,
      details: {
        ...newLoan.details,
        firstInstallmentNo: 30,
        firstInstallmentDate: '2027-06-05',
      },
    };
    const rows = buildSchedule(midway, { includeSimulated: false }).rows;
    // MRR is 6.5% by then: 6.5 − 3
    expect(rows[0]).toMatchObject({ no: 30, promotionYear: 3, rate: 3.5 });
    expect(rows[6]).toMatchObject({ no: 36, promotionYear: 3 });
    expect(rows[7].promotionYear).toBeUndefined();
  });

  it('keeps plans without a promotion working', () => {
    expect(SAMPLE_LOAN.promotion).toBeUndefined();
    expect(buildSchedule(SAMPLE_LOAN, actualOnly).rows[0].promotionYear).toBe(
      undefined,
    );
  });
});
