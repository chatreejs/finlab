import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { RootState } from '@config';
import { buildSchedule, compareSchedules, progressAt } from './amortization';
import { getActivePlan } from './slice';

/** The active plan, its schedules with and without simulation, and its progress as of today */
export const useLoanSchedules = () => {
  const loan = useSelector((state: RootState) =>
    getActivePlan(state.loanTracker),
  );
  const today = dayjs().format('YYYY-MM-DD');

  return useMemo(() => {
    const baseline = buildSchedule(loan, { includeSimulated: false });
    const simulated = buildSchedule(loan, { includeSimulated: true });
    const hasSimulation = loan.extraPayments.some(
      (extra) => extra.kind === 'simulated' && extra.enabled,
    );
    return {
      loan,
      today,
      baseline,
      simulated,
      hasSimulation,
      comparison: compareSchedules(baseline, simulated),
      progress: progressAt(baseline, loan.details.openingBalance, today),
    };
  }, [loan, today]);
};
