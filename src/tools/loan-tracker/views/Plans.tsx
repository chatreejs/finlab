import {
  CopyOutlined,
  DeleteOutlined,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Popconfirm,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { AppDispatch } from '@config';
import { formatMoney, formatMonth, formatRate } from '@utils';
import NewPlanModal from '../components/NewPlanModal';
import PlansBalanceChart from '../components/PlansBalanceChart';
import { loanTrackerPath } from '../paths';
import { deletePlan, duplicatePlan, setActivePlan } from '../slice';
import { IPlanSummary, usePlanSummaries } from '../usePlanSummaries';

const { Title, Text } = Typography;

const Swatch: React.FC<{ color?: string }> = ({ color }) => (
  <span
    aria-hidden
    style={{
      display: 'inline-block',
      width: 10,
      height: 10,
      borderRadius: 2,
      background: color ?? 'transparent',
    }}
  />
);

const Plans: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { summaries, activePlanId, today } = usePlanSummaries();
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const activeCurrency =
    summaries.find((s) => s.plan.id === activePlanId)?.plan.details.currency ??
    'THB';
  const charted = summaries.filter((summary) => summary.color);

  const open = (id: string) => {
    dispatch(setActivePlan(id));
    void navigate(loanTrackerPath());
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          Plans
        </Title>
        <Text type="secondary">
          Keep each loan, or each way of paying one off, as its own plan.
          Duplicate a plan to try changes without touching the original.
        </Text>
      </div>

      <Card
        title={`${summaries.length} ${summaries.length === 1 ? 'plan' : 'plans'}`}
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setNewPlanOpen(true)}
          >
            New plan
          </Button>
        }
      >
        <Table<IPlanSummary>
          size="middle"
          rowKey={(summary) => summary.plan.id}
          dataSource={summaries}
          pagination={false}
          scroll={{ x: 900 }}
          onRow={(summary) => ({
            onDoubleClick: () => open(summary.plan.id),
          })}
          columns={[
            {
              title: 'Plan',
              key: 'name',
              render: (_, { plan, color }) => (
                <Space>
                  <Swatch color={color} />
                  <Button
                    type="link"
                    style={{ padding: 0, fontWeight: 600 }}
                    onClick={() => open(plan.id)}
                  >
                    {plan.details.name}
                  </Button>
                  {plan.id === activePlanId && <Tag color="blue">Open</Tag>}
                </Space>
              ),
            },
            {
              title: 'Outstanding now',
              key: 'balance',
              align: 'right',
              render: (_, { plan, progress }) =>
                formatMoney(progress.balance, plan.details.currency),
            },
            {
              title: 'Rate now',
              key: 'rate',
              align: 'right',
              render: (_, { rate }) => formatRate(rate, 3),
            },
            {
              title: 'Installment',
              key: 'installment',
              align: 'right',
              render: (_, { plan, installment }) =>
                formatMoney(installment, plan.details.currency),
            },
            {
              title: 'Interest still to pay',
              key: 'interest',
              align: 'right',
              render: (_, { plan, schedule, progress }) =>
                formatMoney(
                  schedule.totalInterest - progress.interestPaid,
                  plan.details.currency,
                ),
            },
            {
              title: 'Payoff',
              key: 'payoff',
              align: 'right',
              render: (_, { schedule }) => {
                const last = schedule.rows.at(-1);
                return schedule.paidOff && last ? (
                  formatMonth(last.month)
                ) : (
                  <Tag color="error">Not paid off</Tag>
                );
              },
            },
            {
              key: 'actions',
              align: 'right',
              width: 140,
              render: (_, { plan }) => (
                <Space size={0}>
                  <Tooltip title="Open">
                    <Button
                      type="text"
                      icon={<RightOutlined />}
                      aria-label={`Open ${plan.details.name}`}
                      onClick={() => open(plan.id)}
                    />
                  </Tooltip>
                  <Tooltip title="Duplicate">
                    <Button
                      type="text"
                      icon={<CopyOutlined />}
                      aria-label={`Duplicate ${plan.details.name}`}
                      onClick={() => dispatch(duplicatePlan(plan.id))}
                    />
                  </Tooltip>
                  <Popconfirm
                    title={`Delete “${plan.details.name}”?`}
                    description="Its settings and extra payments are removed for good."
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    disabled={summaries.length <= 1}
                    onConfirm={() => dispatch(deletePlan(plan.id))}
                  >
                    <Tooltip
                      title={
                        summaries.length <= 1
                          ? 'The only plan cannot be deleted'
                          : 'Delete'
                      }
                    >
                      <Button
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        aria-label={`Delete ${plan.details.name}`}
                        disabled={summaries.length <= 1}
                      />
                    </Tooltip>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>

      {summaries.length > 1 && (
        <Card
          title="Outstanding principal by plan"
          extra={
            <Text type="secondary">
              Without simulated extra payments
              {charted.length < summaries.length &&
                ` · first ${charted.length} plans`}
            </Text>
          }
        >
          <PlansBalanceChart summaries={charted} today={today} />
        </Card>
      )}

      <NewPlanModal
        open={newPlanOpen}
        defaultCurrency={activeCurrency}
        onClose={() => setNewPlanOpen(false)}
      />
    </Space>
  );
};

export default Plans;
