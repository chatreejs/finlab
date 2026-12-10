import { AimOutlined } from '@ant-design/icons';
import { Alert, Button, Card, DatePicker, Form, Space, Typography } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useMemo, useState } from 'react';

import { ILoanState } from '../interfaces';
import { formatMoney, formatMonth } from '@utils';
import { requiredMonthlyExtra } from '../amortization';

const { Text } = Typography;

interface PayoffGoalProps {
  loan: ILoanState;
  /** The payoff month of the current simulation */
  simulatedPayoff?: string;
  onAdd: (from: string, amount: number) => void;
}

/** Works out the monthly extra payment that reaches a payoff month */
const PayoffGoal: React.FC<PayoffGoalProps> = ({
  loan,
  simulatedPayoff,
  onAdd,
}) => {
  const [from, setFrom] = useState<Dayjs>(dayjs().add(1, 'month'));
  // Default to two years before the simulated payoff, a target that needs a real extra amount
  const [target, setTarget] = useState<Dayjs>(() =>
    simulatedPayoff
      ? dayjs(simulatedPayoff).subtract(2, 'year')
      : dayjs().add(10, 'year'),
  );
  const fromMonth = from.format('YYYY-MM');
  const targetMonth = target.format('YYYY-MM');

  const amount = useMemo(
    () => requiredMonthlyExtra(loan, fromMonth, targetMonth),
    [loan, fromMonth, targetMonth],
  );
  const alreadyMet =
    amount === undefined &&
    !!simulatedPayoff &&
    simulatedPayoff.slice(0, 7) <= targetMonth;

  return (
    <Card
      title={
        <Space>
          <AimOutlined />
          Payoff goal
        </Space>
      }
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        How much extra to pay each month, on top of the simulation, to be
        debt-free by a month you choose.
      </Text>
      <Form layout="vertical">
        <Space wrap>
          <Form.Item label="Debt-free by" style={{ marginBottom: 12 }}>
            <DatePicker
              picker="month"
              format="MMM YYYY"
              allowClear={false}
              value={target}
              onChange={(value: Dayjs | null) => value && setTarget(value)}
            />
          </Form.Item>
          <Form.Item label="Start paying from" style={{ marginBottom: 12 }}>
            <DatePicker
              picker="month"
              format="MMM YYYY"
              allowClear={false}
              value={from}
              onChange={(value: Dayjs | null) => value && setFrom(value)}
            />
          </Form.Item>
        </Space>
      </Form>
      {amount !== undefined ? (
        <Alert
          type="info"
          showIcon
          message={
            <>
              Pay{' '}
              <Text strong>{formatMoney(amount, loan.details.currency)}</Text>{' '}
              extra every month from {formatMonth(fromMonth)}.
            </>
          }
          action={
            <Button size="small" onClick={() => onAdd(fromMonth, amount)}>
              Add to simulation
            </Button>
          }
        />
      ) : alreadyMet ? (
        <Alert
          type="success"
          showIcon
          message={`The simulation already pays off by ${formatMonth(targetMonth)}.`}
        />
      ) : (
        <Alert
          type="warning"
          showIcon
          message="This goal can't be reached with a monthly extra payment from that month."
        />
      )}
    </Card>
  );
};

export default PayoffGoal;
