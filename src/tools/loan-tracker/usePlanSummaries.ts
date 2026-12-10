import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { CATEGORICAL_COLORS, RootState } from '@config';
import {
  buildSchedule,
  IScheduleProgress,
  progressAt,
  valueAt,
} from './amortization';
import { ILoanPlan, ISchedule } from './interfaces';

export interface IPlanSummary {
  plan: ILoanPlan;
  /** The plan's chart color, taken from its place in the list. Undefined past eight. */
  color?: string;
  /** Without simulated extra payments */
  schedule: ISchedule;
  progress: IScheduleProgress;
  rate: number;
  installment: number;
}

/** Each plan's schedule without simulation, and its progress as of today */
export const usePlanSummaries = () => {
  const { plans, activePlanId } = useSelector(
    (state: RootState) => state.loanTracker,
  );
  const today = dayjs().format('YYYY-MM-DD');

  const summaries = useMemo(() => {
    const month = today.slice(0, 7);
    return plans.map((plan, index): IPlanSummary => {
      const schedule = buildSchedule(plan, { includeSimulated: false });
      return {
        plan,
        color: CATEGORICAL_COLORS[index],
        schedule,
        progress: progressAt(schedule, plan.details.openingBalance, today),
        rate: Math.max(
          0,
          valueAt(plan.mrr, month) - valueAt(plan.mrrDiscount, month),
        ),
        installment: valueAt(plan.installment, month),
      };
    });
  }, [plans, today]);

  return { summaries, activePlanId, today };
};
