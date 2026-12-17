import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { CATEGORICAL_COLORS, RootState } from '@config';
import { buildSchedule } from './amortization';
import { IOfferResult, simulateOffer } from './refinance';
import { getActivePlan } from './slice';

export interface IOfferSummary extends IOfferResult {
  /** The current plan has the first categorical color; offers follow in list order */
  color: string;
}

/** The active plan's schedule without simulation, and each offer compared with it */
export const useRefinance = () => {
  const loan = useSelector((state: RootState) =>
    getActivePlan(state.loanTracker),
  );
  const today = dayjs().format('YYYY-MM-DD');

  return useMemo(() => {
    const baseline = buildSchedule(loan, { includeSimulated: false });
    const offers = (loan.refinanceOffers ?? []).map(
      (offer, index): IOfferSummary => ({
        ...simulateOffer(loan, baseline, offer),
        color: CATEGORICAL_COLORS[(index + 1) % CATEGORICAL_COLORS.length],
      }),
    );
    return {
      loan,
      today,
      baseline,
      offers,
      currentColor: CATEGORICAL_COLORS[0],
    };
  }, [loan, today]);
};
