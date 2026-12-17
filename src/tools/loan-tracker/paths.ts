export const LOAN_TRACKER_PATH = '/loan-tracker';

export type LoanTrackerPage =
  'plans' | 'schedule' | 'simulator' | 'refinance' | 'settings';

/** The URL of a Loan Tracker page, or of the overview when no page is given */
export const loanTrackerPath = (page?: LoanTrackerPage): string =>
  page ? `${LOAN_TRACKER_PATH}/${page}` : LOAN_TRACKER_PATH;
