import { describe, expect, it } from 'vitest';

import { buildSchedule } from './amortization';
import { IRefinanceOffer } from './interfaces';
import {
  MAX_OFFERS,
  newOffer,
  offerCosts,
  offerToPlan,
  simulateOffer,
} from './refinance';
import { SAMPLE_LOAN } from './sample-loan';
import reducer, {
  getActivePlan,
  initialLoanTrackerState,
  removeRefinanceOffer,
  toggleRefinanceOffer,
  upsertRefinanceOffer,
} from './slice';

const loan = SAMPLE_LOAN;
const baseline = buildSchedule(loan, { includeSimulated: false });

/** An offer at the plan's own rates in Jan 2026 (MRR 6.77, MRR − 3.45), with no costs */
const sameRates = (
  changes: Partial<IRefinanceOffer> = {},
): IRefinanceOffer => ({
  id: 'offer',
  name: 'Offer',
  kind: 'retention',
  switchMonth: '2026-01',
  mrr: 6.77,
  years: [
    { kind: 'mrrDiscount', value: 3.45 },
    { kind: 'mrrDiscount', value: 3.45 },
    { kind: 'mrrDiscount', value: 3.45 },
  ],
  mrrDiscountAfter: 3.45,
  costs: {
    prepaymentPenalty: { basis: 'percent', value: 0, financed: false },
    registrationFee: { basis: 'percent', value: 0, financed: false },
    fixedFees: { basis: 'amount', value: 0, financed: false },
    retentionFee: { basis: 'amount', value: 0, financed: false },
  },
  enabled: true,
  ...changes,
});

describe('simulateOffer', () => {
  it('matches the current plan when the offer keeps its rates', () => {
    const result = simulateOffer(loan, baseline, sameRates());
    expect(result.error).toBeUndefined();
    expect(result.interestSaved).toBeCloseTo(0, 1);
    expect(result.monthsSaved).toBe(0);
    expect(result.schedule?.rows).toHaveLength(baseline.rows.length);
  });

  it('switches at the balance due that month and keeps the installment numbers', () => {
    const result = simulateOffer(loan, baseline, sameRates());
    const row = baseline.rows.find((r) => r.month === '2026-01');
    expect(result.balanceAtSwitch).toBe(row?.openingBalance);
    expect(result.loan?.details.firstInstallmentNo).toBe(1);
    expect(result.loan?.details.firstInstallmentDate).toBe(row?.date);
    const switched = result.schedule?.rows.find((r) => r.month === '2026-01');
    expect(switched?.no).toBe(row?.no);
    expect(switched?.promotionYear).toBe(1);
  });

  it('saves interest and time at a lower rate, net of costs', () => {
    const result = simulateOffer(
      loan,
      baseline,
      sameRates({
        kind: 'refinance',
        mrr: 7,
        years: [
          { kind: 'fixed', value: 1.99 },
          { kind: 'fixed', value: 2.5 },
          { kind: 'mrrDiscount', value: 4 },
        ],
        mrrDiscountAfter: 3.75,
        costs: {
          ...sameRates().costs,
          registrationFee: { basis: 'percent', value: 1, financed: false },
          fixedFees: { basis: 'amount', value: 5000, financed: false },
        },
      }),
    );
    expect(result.interestSaved).toBeGreaterThan(0);
    expect(result.monthsSaved).toBeGreaterThan(0);
    expect(result.costs.total).toBeCloseTo(
      result.balanceAtSwitch * 0.01 + 5000,
      2,
    );
    expect(result.netSavings).toBeCloseTo(
      result.interestSaved - result.costs.total,
      2,
    );
    // The net savings start below zero, break even, and end at the total
    expect(result.netSavingsSeries[0].value).toBeLessThan(0);
    expect(result.breakEven).toBeDefined();
    expect(result.netSavingsSeries.at(-1)?.value).toBeCloseTo(
      result.netSavings,
      1,
    );
    expect(result.schedule?.rows.find((r) => r.month === '2026-01')?.rate).toBe(
      1.99,
    );
  });

  it('adds financed costs to the new balance and charges interest on them', () => {
    const cash = simulateOffer(
      loan,
      baseline,
      sameRates({
        costs: {
          ...sameRates().costs,
          retentionFee: { basis: 'amount', value: 10000, financed: false },
        },
      }),
    );
    const financed = simulateOffer(
      loan,
      baseline,
      sameRates({
        costs: {
          ...sameRates().costs,
          retentionFee: { basis: 'amount', value: 10000, financed: true },
        },
      }),
    );
    expect(cash.loan?.details.openingBalance).toBeCloseTo(
      cash.balanceAtSwitch,
      2,
    );
    expect(financed.loan?.details.openingBalance).toBeCloseTo(
      financed.balanceAtSwitch + 10000,
      2,
    );
    expect(financed.netSavings).toBeLessThan(cash.netSavings);
    expect(cash.breakEven).toBeUndefined();
  });

  it('refuses a switch month outside the schedule', () => {
    const result = simulateOffer(
      loan,
      baseline,
      sameRates({ switchMonth: '2020-01' }),
    );
    expect(result.error).toMatch(/switch month/);
    expect(result.schedule).toBeUndefined();
  });
});

describe('offerCosts', () => {
  it('counts only the costs of the offer kind', () => {
    const offer = sameRates({
      costs: {
        prepaymentPenalty: { basis: 'percent', value: 3, financed: false },
        registrationFee: { basis: 'percent', value: 1, financed: true },
        fixedFees: { basis: 'amount', value: 2000, financed: false },
        retentionFee: { basis: 'amount', value: 7000, financed: false },
      },
    });
    expect(offerCosts({ ...offer, kind: 'retention' }, 1_000_000)).toEqual({
      items: [
        { key: 'retentionFee', amount: 7000, financed: false },
        { key: 'fixedFees', amount: 2000, financed: false },
      ],
      cash: 9000,
      financed: 0,
      total: 9000,
    });
    const refinance = offerCosts({ ...offer, kind: 'refinance' }, 1_000_000);
    expect(refinance.cash).toBe(32000);
    expect(refinance.financed).toBe(10000);
    expect(refinance.total).toBe(42000);
  });
});

describe('newOffer', () => {
  it('switches at the first installment after today at the current rates', () => {
    const offer = newOffer(loan, baseline, 'refinance', '2026-03-10', 'Bank');
    expect(offer.switchMonth).toBe('2026-04');
    expect(offer.mrr).toBe(6.77);
    expect(offer.mrrDiscountAfter).toBe(3.45);
    // Installment 58 is past the first 3 years
    expect(offer.costs.prepaymentPenalty.value).toBe(0);
  });
});

describe('offerToPlan', () => {
  it('makes a plan that starts at the switch with the offer as its promotion', () => {
    const result = simulateOffer(loan, baseline, sameRates({ name: 'Bank B' }));
    const plan = offerToPlan(loan, result);
    expect(plan?.details.name).toBe('My loan → Bank B');
    expect(plan?.details.openingBalance).toBeCloseTo(result.balanceAtSwitch, 2);
    expect(plan?.promotion?.enabled).toBe(true);
    expect(plan?.refinanceOffers).toEqual([]);
    const schedule = plan && buildSchedule(plan, { includeSimulated: false });
    expect(schedule?.totalInterest).toBeCloseTo(
      (result.schedule?.totalInterest ?? 0) -
        baseline.rows
          .filter((r) => r.month < '2026-01')
          .reduce((s, r) => s + r.interest, 0),
      1,
    );
  });
});

describe('offer actions', () => {
  const draft = { ...sameRates(), id: undefined };

  it('adds offers up to the limit, toggles and removes them', () => {
    let state = initialLoanTrackerState;
    for (let i = 0; i < MAX_OFFERS + 2; i++) {
      state = reducer(state, upsertRefinanceOffer({ ...draft, name: `${i}` }));
    }
    const offers = getActivePlan(state).refinanceOffers ?? [];
    expect(offers).toHaveLength(MAX_OFFERS);

    const id = offers[0].id;
    state = reducer(state, toggleRefinanceOffer(id));
    expect(getActivePlan(state).refinanceOffers?.[0].enabled).toBe(false);
    state = reducer(
      state,
      upsertRefinanceOffer({ ...offers[0], name: 'Renamed' }),
    );
    expect(getActivePlan(state).refinanceOffers?.[0].name).toBe('Renamed');
    state = reducer(state, removeRefinanceOffer(id));
    expect(getActivePlan(state).refinanceOffers).toHaveLength(MAX_OFFERS - 1);
  });
});
