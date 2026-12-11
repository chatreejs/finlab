import { Navigate, Route, Routes } from 'react-router-dom';

import { LOAN_TRACKER_PATH, LoanTrackerRoutes } from './tools/loan-tracker';
import {
  SALARY_TRACKER_PATH,
  SalaryTrackerRoutes,
} from './tools/salary-tracker';
import Home from './views/home/Home';

const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path={`${LOAN_TRACKER_PATH}/*`} element={<LoanTrackerRoutes />} />
    <Route
      path={`${SALARY_TRACKER_PATH}/*`}
      element={<SalaryTrackerRoutes />}
    />
    <Route path="*" element={<Navigate to="/" />} />
  </Routes>
);

export default AppRoutes;
