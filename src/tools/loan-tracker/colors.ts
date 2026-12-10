import { CHART_COLORS } from '@config';

/** What each chart color means in Loan Tracker */
export const SERIES_COLORS = {
  principal: CHART_COLORS.blue,
  interest: CHART_COLORS.orange,
  extra: CHART_COLORS.aqua,
  currentPlan: CHART_COLORS.blue,
  simulation: CHART_COLORS.aqua,
  mrr: CHART_COLORS.blue,
  mrrDiscount: CHART_COLORS.orange,
  rate: CHART_COLORS.violet,
} as const;
