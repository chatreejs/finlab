import { ClearOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Popconfirm,
  Row,
  Space,
  Typography,
} from 'antd';
import { useState } from 'react';
import { useDispatch } from 'react-redux';

import BalanceChart from '../components/BalanceChart';
import CumulativeInterestChart from '../components/CumulativeInterestChart';
import ExtraPaymentModal from '../components/ExtraPaymentModal';
import { StatCard } from '@components';
import { AppDispatch } from '@config';
import { useLoanSchedules } from '../useLoanSchedules';
import { IExtraPayment } from '../interfaces';
import { clearSimulatedExtraPayments, upsertExtraPayment } from '../slice';
import { formatDuration, formatMoney, formatMonth } from '@utils';
import ExtraPaymentTable from '../components/ExtraPaymentTable';
import PayoffGoal from '../components/PayoffGoal';

const { Title, Text } = Typography;

const Simulator: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { loan, today, baseline, simulated, hasSimulation, comparison } =
    useLoanSchedules();
  const [modal, setModal] = useState<{
    open: boolean;
    extraPayment?: IExtraPayment;
  }>({ open: false });
  const { currency } = loan.details;
  const money = (value: number) => formatMoney(value, currency);
  const payoff = (date?: string) =>
    date ? formatMonth(date.slice(0, 7)) : 'Not paid off';
  const simulatedExtra = simulated.totalExtra - baseline.totalExtra;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          Extra payment simulator
        </Title>
        <Text type="secondary">
          Try extra principal payments and see how much interest and time they
          save, compared with the current plan.
        </Text>
      </div>

      {!hasSimulation && (
        <Alert
          type="info"
          showIcon
          message="No simulation is on"
          description="Add a simulated extra payment, or switch one on below, to compare it with the current plan."
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Interest saved"
            value={money(comparison.interestSaved)}
            description={`${money(simulated.totalInterest)} instead of ${money(baseline.totalInterest)}`}
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Time saved"
            value={formatDuration(comparison.monthsSaved)}
            description={`${simulated.rows.length} installments instead of ${baseline.rows.length}`}
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Payoff"
            value={payoff(comparison.simulatedPayoff)}
            description={`Current plan: ${payoff(comparison.baselinePayoff)}`}
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Simulated extra paid"
            value={money(simulatedExtra)}
            description={
              simulatedExtra > 0
                ? `Each ${money(1)} extra saves ${money(comparison.interestSaved / simulatedExtra)} of interest`
                : 'Nothing simulated yet'
            }
          />
        </Col>
      </Row>

      <Card
        title="Extra payments"
        extra={
          <Space wrap>
            <Popconfirm
              title="Delete all simulated extra payments?"
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={() => dispatch(clearSimulatedExtraPayments())}
            >
              <Button icon={<ClearOutlined />}>Clear simulation</Button>
            </Popconfirm>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModal({ open: true })}
            >
              Add
            </Button>
          </Space>
        }
      >
        <ExtraPaymentTable
          extraPayments={loan.extraPayments}
          currency={currency}
          onEdit={(extraPayment) => setModal({ open: true, extraPayment })}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card title="Outstanding principal">
            <BalanceChart
              baseline={baseline}
              simulated={simulated}
              openingBalance={loan.details.openingBalance}
              firstInstallmentDate={loan.details.firstInstallmentDate}
              currency={currency}
              today={today}
            />
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <PayoffGoal
            loan={loan}
            simulatedPayoff={comparison.simulatedPayoff}
            onAdd={(from, amount) =>
              dispatch(
                upsertExtraPayment({
                  kind: 'simulated',
                  frequency: 'monthly',
                  from,
                  amount,
                  note: 'Payoff goal',
                  enabled: true,
                }),
              )
            }
          />
        </Col>
      </Row>

      <Card title="Total interest paid">
        <CumulativeInterestChart
          baseline={baseline}
          simulated={simulated}
          currency={currency}
          today={today}
        />
      </Card>

      <ExtraPaymentModal
        open={modal.open}
        extraPayment={modal.extraPayment}
        currency={currency}
        onClose={() => setModal({ open: false })}
      />
    </Space>
  );
};

export default Simulator;
