export const SALARY_TRACKER_PATH = '/salary-tracker';

export type SalaryTrackerPage = 'history' | 'simulator';

/** The URL of a Salary Tracker page, or of the overview when no page is given */
export const salaryTrackerPath = (page?: SalaryTrackerPage): string =>
  page ? `${SALARY_TRACKER_PATH}/${page}` : SALARY_TRACKER_PATH;
