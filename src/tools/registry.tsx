import { BankOutlined } from '@ant-design/icons';

import { LOAN_TRACKER_PATH } from './loan-tracker/paths';

export interface IFinLabTool {
  key: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  /** Where the tool is mounted. Its routes live under `${path}/*`. */
  path: string;
}

/**
 * Every FinLab tool, in menu order. To add a tool, create `src/tools/<tool>`
 * with its routes and, if it keeps state, a reducer. Then list it here, mount
 * its routes in `AppRoutes` and add its reducer to the store.
 */
export const TOOLS: IFinLabTool[] = [
  {
    key: 'loan-tracker',
    name: 'Loan Tracker',
    description:
      'Track a loan’s amortization as MRR and discounts change, and simulate extra principal payments.',
    icon: <BankOutlined />,
    path: LOAN_TRACKER_PATH,
  },
];
