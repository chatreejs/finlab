import {
  CalculatorOutlined,
  DashboardOutlined,
  HistoryOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { Menu } from 'antd';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import styled from 'styled-components';

import { salaryTrackerPath } from './paths';

const ToolHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 20px;
  margin: -8px 0 24px;
  border-bottom: 1px solid #e5e8ec;
`;

const ToolName = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: var(--finlab-primary);
`;

const SubNav = styled(Menu)`
  flex: 1;
  min-width: 0;
  border-bottom: none;
  background: transparent;
`;

const PAGES = [
  { key: salaryTrackerPath(), label: 'Overview', icon: <DashboardOutlined /> },
  {
    key: salaryTrackerPath('history'),
    label: 'History',
    icon: <HistoryOutlined />,
  },
  {
    key: salaryTrackerPath('simulator'),
    label: 'Simulator',
    icon: <CalculatorOutlined />,
  },
];

/** Salary Tracker's header and page tabs */
const SalaryTrackerLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <ToolHeader>
        <ToolName>
          <RiseOutlined />
          Salary Tracker
        </ToolName>
        <SubNav
          mode="horizontal"
          selectedKeys={[location.pathname.replace(/\/$/, '')]}
          items={PAGES}
          onClick={({ key }) => void navigate(key)}
        />
      </ToolHeader>
      <Outlet />
    </>
  );
};

export default SalaryTrackerLayout;
