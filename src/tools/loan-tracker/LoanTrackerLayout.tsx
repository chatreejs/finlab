import {
  AppstoreOutlined,
  BankOutlined,
  CalculatorOutlined,
  DashboardOutlined,
  PlusOutlined,
  SettingOutlined,
  SwapOutlined,
  TableOutlined,
} from '@ant-design/icons';
import { Button, Divider, Menu, Select, Space, Tooltip } from 'antd';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import styled from 'styled-components';

import { AppDispatch, RootState } from '@config';
import NewPlanModal from './components/NewPlanModal';
import { loanTrackerPath } from './paths';
import { getActivePlan, setActivePlan } from './slice';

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
  { key: loanTrackerPath(), label: 'Overview', icon: <DashboardOutlined /> },
  {
    key: loanTrackerPath('schedule'),
    label: 'Schedule',
    icon: <TableOutlined />,
  },
  {
    key: loanTrackerPath('simulator'),
    label: 'Simulator',
    icon: <CalculatorOutlined />,
  },
  {
    key: loanTrackerPath('refinance'),
    label: 'Refinance',
    icon: <SwapOutlined />,
  },
  {
    key: loanTrackerPath('settings'),
    label: 'Settings',
    icon: <SettingOutlined />,
  },
  {
    key: loanTrackerPath('plans'),
    label: 'All plans',
    icon: <AppstoreOutlined />,
  },
];

/** Loan Tracker's header, with the plan picker and the page tabs */
const LoanTrackerLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const { plans } = useSelector((state: RootState) => state.loanTracker);
  const activePlan = useSelector((state: RootState) =>
    getActivePlan(state.loanTracker),
  );
  const [newPlanOpen, setNewPlanOpen] = useState(false);

  return (
    <>
      <ToolHeader>
        <ToolName>
          <BankOutlined />
          Loan Tracker
        </ToolName>
        <Space.Compact>
          <Select
            aria-label="Plan"
            value={activePlan.id}
            onChange={(id: string) => dispatch(setActivePlan(id))}
            options={plans.map((plan) => ({
              label: plan.details.name,
              value: plan.id,
            }))}
            style={{ minWidth: 200, maxWidth: 280 }}
            popupMatchSelectWidth={false}
            showSearch={plans.length > 6}
            optionFilterProp="label"
            popupRender={(menu) => (
              <>
                {menu}
                <Divider style={{ margin: '4px 0' }} />
                <Button
                  type="text"
                  block
                  icon={<AppstoreOutlined />}
                  style={{ textAlign: 'left' }}
                  onClick={() => void navigate(loanTrackerPath('plans'))}
                >
                  Manage plans
                </Button>
              </>
            )}
          />
          <Tooltip title="New plan">
            <Button
              icon={<PlusOutlined />}
              aria-label="New plan"
              onClick={() => setNewPlanOpen(true)}
            />
          </Tooltip>
        </Space.Compact>
        <SubNav
          mode="horizontal"
          selectedKeys={[location.pathname.replace(/\/$/, '')]}
          items={PAGES}
          onClick={({ key }) => void navigate(key)}
        />
      </ToolHeader>
      {/* Remount pages when the plan changes, so page numbers and goals reset */}
      <Outlet key={activePlan.id} />
      <NewPlanModal
        open={newPlanOpen}
        defaultCurrency={activePlan.details.currency}
        onClose={() => setNewPlanOpen(false)}
      />
    </>
  );
};

export default LoanTrackerLayout;
