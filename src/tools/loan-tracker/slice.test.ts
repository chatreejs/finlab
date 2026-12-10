import { describe, expect, it } from 'vitest';

import { SAMPLE_LOAN } from './sample-loan';
import reducer, {
  addPlan,
  clearSimulatedExtraPayments,
  deletePlan,
  duplicatePlan,
  getActivePlan,
  initialLoanTrackerState,
  markExtraPaymentActual,
  replaceActivePlan,
  SAMPLE_PLAN_ID,
  setActivePlan,
  setPromotion,
  toggleExtraPayment,
  updateDetails,
  upsertExtraPayment,
  upsertTimelineEntry,
} from './slice';

const initial = initialLoanTrackerState;

describe('plans', () => {
  it('adds a plan and opens it', () => {
    const state = reducer(
      initial,
      addPlan({
        ...SAMPLE_LOAN,
        details: { ...SAMPLE_LOAN.details, name: 'Car' },
      }),
    );
    expect(state.plans).toHaveLength(2);
    expect(getActivePlan(state).details.name).toBe('Car');
    expect(getActivePlan(state).id).not.toBe(SAMPLE_PLAN_ID);
  });

  it('duplicates a plan with a new name and edits only the copy', () => {
    let state = reducer(initial, duplicatePlan(SAMPLE_PLAN_ID));
    state = reducer(state, duplicatePlan(SAMPLE_PLAN_ID));
    expect(state.plans.map((p) => p.details.name)).toEqual([
      'My loan',
      'My loan (copy 2)',
      'My loan (copy)',
    ]);
    state = reducer(state, updateDetails({ openingBalance: 1 }));
    expect(state.plans[0].details.openingBalance).toBe(
      SAMPLE_LOAN.details.openingBalance,
    );
    expect(getActivePlan(state).details.openingBalance).toBe(1);
  });

  it('switches plans and keeps edits on the active one', () => {
    let state = reducer(initial, duplicatePlan(SAMPLE_PLAN_ID));
    const copyId = state.activePlanId;
    state = reducer(state, setActivePlan(SAMPLE_PLAN_ID));
    state = reducer(state, clearSimulatedExtraPayments());
    expect(state.plans[0].extraPayments).toHaveLength(3);
    expect(
      state.plans.find((p) => p.id === copyId)!.extraPayments,
    ).toHaveLength(5);
    // An unknown id changes nothing
    expect(reducer(state, setActivePlan('nope')).activePlanId).toBe(
      SAMPLE_PLAN_ID,
    );
  });

  it('deletes a plan and opens its neighbour, but never the last plan', () => {
    let state = reducer(initial, duplicatePlan(SAMPLE_PLAN_ID));
    const copyId = state.activePlanId;
    state = reducer(state, deletePlan(copyId));
    expect(state.plans).toHaveLength(1);
    expect(state.activePlanId).toBe(SAMPLE_PLAN_ID);
    expect(reducer(state, deletePlan(SAMPLE_PLAN_ID)).plans).toHaveLength(1);
  });

  it('replaces the active plan but keeps its id', () => {
    const state = reducer(
      initial,
      replaceActivePlan({ ...SAMPLE_LOAN, extraPayments: [] }),
    );
    expect(getActivePlan(state)).toMatchObject({
      id: SAMPLE_PLAN_ID,
      extraPayments: [],
    });
  });
});

describe('the active plan', () => {
  it('replaces the entry of the same month and keeps the timeline sorted', () => {
    let state = reducer(
      initial,
      upsertTimelineEntry({ key: 'mrr', entry: { from: '2024-11', value: 7 } }),
    );
    state = reducer(
      state,
      upsertTimelineEntry({ key: 'mrr', entry: { from: '2023-01', value: 8 } }),
    );
    const { mrr } = getActivePlan(state);
    expect(mrr.filter((e) => e.from === '2024-11')).toHaveLength(1);
    expect(mrr.find((e) => e.from === '2024-11')?.value).toBe(7);
    expect(mrr[0]).toMatchObject({ from: '2023-01', value: 8 });
  });

  it('adds, toggles and promotes a simulated extra payment', () => {
    let state = reducer(
      initial,
      upsertExtraPayment({
        kind: 'simulated',
        frequency: 'once',
        from: '2030-01',
        amount: 50000,
        enabled: true,
      }),
    );
    const find = () =>
      getActivePlan(state).extraPayments.find((e) => e.from === '2030-01')!;
    expect(find().id).toBeTruthy();
    state = reducer(state, toggleExtraPayment(find().id));
    expect(find().enabled).toBe(false);
    state = reducer(state, markExtraPaymentActual(find().id));
    expect(find()).toMatchObject({ kind: 'actual', enabled: true });
  });

  it('sets the promotion of the active plan only', () => {
    let state = reducer(initial, duplicatePlan(SAMPLE_PLAN_ID));
    state = reducer(
      state,
      setPromotion({
        enabled: true,
        years: [
          { kind: 'fixed', value: 2.5 },
          { kind: 'mrrDiscount', value: 3 },
          { kind: 'mrrDiscount', value: 2.5 },
        ],
      }),
    );
    expect(getActivePlan(state).promotion?.years[0]).toEqual({
      kind: 'fixed',
      value: 2.5,
    });
    expect(state.plans[0].promotion).toBeUndefined();
  });
});
