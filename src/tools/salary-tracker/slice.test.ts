import { describe, expect, it } from 'vitest';

import reducer, {
  addScenario,
  initialSalaryTrackerState,
  MAX_SCENARIOS,
  removeScenario,
  upsertPromotion,
  upsertSalary,
} from './slice';

const initial = initialSalaryTrackerState;

describe('salaries', () => {
  it('keeps changes sorted and one per month', () => {
    let state = reducer(initial, upsertSalary({ from: '2024-01', amount: 2 }));
    state = reducer(state, upsertSalary({ from: '2023-01', amount: 1 }));
    state = reducer(state, upsertSalary({ from: '2024-01', amount: 3 }));
    expect(state.salaries.map((e) => [e.from, e.amount])).toEqual([
      ['2023-01', 1],
      ['2024-01', 3],
    ]);
  });
});

describe('scenarios', () => {
  it('never removes the last scenario', () => {
    let state = initial;
    for (const { id } of initial.scenarios)
      state = reducer(state, removeScenario(id));
    expect(state.scenarios).toHaveLength(1);
  });

  it('stops at the color limit', () => {
    let state = initial;
    for (let i = 0; i < MAX_SCENARIOS + 2; i++)
      state = reducer(
        state,
        addScenario({
          name: `S${i}`,
          annualRaise: 3,
          bonusMonths: 1,
          promotions: [],
        }),
      );
    expect(state.scenarios).toHaveLength(MAX_SCENARIOS);
  });

  it('sorts promotions by month', () => {
    let state = reducer(
      initial,
      upsertPromotion('steady', { month: '2028-01', raise: 10 }),
    );
    state = reducer(
      state,
      upsertPromotion('steady', { month: '2027-01', raise: 15 }),
    );
    expect(state.scenarios[0].promotions.map((p) => p.month)).toEqual([
      '2027-01',
      '2028-01',
    ]);
  });
});
