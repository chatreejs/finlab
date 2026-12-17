import { Navigate, Route, Routes } from 'react-router-dom';

import LoanTrackerLayout from './LoanTrackerLayout';
import { LOAN_TRACKER_PATH } from './paths';
import Overview from './views/Overview';
import Plans from './views/Plans';
import Refinance from './views/Refinance';
import Schedule from './views/Schedule';
import Settings from './views/Settings';
import Simulator from './views/Simulator';

/** Mounted at `/loan-tracker/*` */
const LoanTrackerRoutes: React.FC = () => (
  <Routes>
    <Route element={<LoanTrackerLayout />}>
      <Route index element={<Overview />} />
      <Route path="plans" element={<Plans />} />
      <Route path="schedule" element={<Schedule />} />
      <Route path="simulator" element={<Simulator />} />
      <Route path="refinance" element={<Refinance />} />
      <Route path="settings" element={<Settings />} />
      <Route path="*" element={<Navigate to={LOAN_TRACKER_PATH} />} />
    </Route>
  </Routes>
);

export default LoanTrackerRoutes;
