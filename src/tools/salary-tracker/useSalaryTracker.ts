import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { RootState } from '@config';
import { initialSalaryTrackerState } from './slice';
import {
  incomeByMonth,
  incomeByYear,
  listRaises,
  projectScenario,
  salaryAt,
} from './salary';

/** The saved data plus everything computed from it, memoized */
export const useSalaryTracker = () => {
  const saved = useSelector((root: RootState) => root.salaryTracker);
  // Settings added later are missing from older saves
  const state = useMemo(
    () => ({
      ...saved,
      simulation: {
        ...initialSalaryTrackerState.simulation,
        ...saved.simulation,
      },
    }),
    [saved],
  );
  const today = dayjs().format('YYYY-MM');

  const history = useMemo(() => {
    const { salaries, bonuses } = state;
    const starts = [salaries[0]?.from, bonuses[0]?.month].filter(Boolean);
    const first = starts.sort()[0];
    // End at today, or at a later recorded change if there is one
    const lastChange = salaries.at(-1)?.from ?? today;
    const last = lastChange > today ? lastChange : today;
    const months = first ? incomeByMonth(salaries, bonuses, first, last) : [];
    return {
      months,
      years: incomeByYear(months.filter((m) => m.month <= today)),
      raises: listRaises(salaries),
      currentSalary: salaryAt(salaries, today),
    };
  }, [state, today]);

  const projections = useMemo(
    () =>
      state.scenarios.map((scenario) =>
        projectScenario(
          state.salaries,
          state.bonuses,
          state.simulation,
          scenario,
          today,
        ),
      ),
    [state, today],
  );

  return { ...state, today, ...history, projections };
};
