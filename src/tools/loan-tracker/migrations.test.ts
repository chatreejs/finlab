import { describe, expect, it } from 'vitest';

import { FIRST_PLAN_ID, migrateToPlans } from './migrations';
import { SAMPLE_LOAN } from './sample-loan';
import { initialLoanTrackerState } from './slice';

describe('migrateToPlans', () => {
  it('wraps a single saved loan as the first plan', () => {
    expect(migrateToPlans(SAMPLE_LOAN)).toEqual({
      plans: [{ ...SAMPLE_LOAN, id: FIRST_PLAN_ID }],
      activePlanId: FIRST_PLAN_ID,
    });
  });

  it('leaves plans and missing state alone', () => {
    expect(migrateToPlans(initialLoanTrackerState)).toBe(
      initialLoanTrackerState,
    );
    expect(migrateToPlans(undefined)).toBeUndefined();
  });
});
