import { Navigate, Route, Routes } from 'react-router-dom';

import SalaryTrackerLayout from './SalaryTrackerLayout';
import { SALARY_TRACKER_PATH } from './paths';
import History from './views/History';
import Overview from './views/Overview';
import Simulator from './views/Simulator';

/** Mounted at `/salary-tracker/*` */
const SalaryTrackerRoutes: React.FC = () => (
  <Routes>
    <Route element={<SalaryTrackerLayout />}>
      <Route index element={<Overview />} />
      <Route path="history" element={<History />} />
      <Route path="simulator" element={<Simulator />} />
      <Route path="*" element={<Navigate to={SALARY_TRACKER_PATH} />} />
    </Route>
  </Routes>
);

export default SalaryTrackerRoutes;
