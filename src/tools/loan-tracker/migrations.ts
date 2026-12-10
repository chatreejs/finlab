import { ILoanState, ILoanTrackerState } from './interfaces';

/** The id given to the loan saved before plans existed */
export const FIRST_PLAN_ID = 'plan-1';

/**
 * Before plans existed, the tool kept one loan as its whole state. This wraps
 * that loan as the first plan and returns a state that has plans unchanged.
 */
export const migrateToPlans = (
  state: ILoanState | ILoanTrackerState | undefined,
): ILoanTrackerState | undefined => {
  if (!state || !('details' in state)) return state;
  return {
    plans: [{ ...state, id: FIRST_PLAN_ID }],
    activePlanId: FIRST_PLAN_ID,
  };
};
