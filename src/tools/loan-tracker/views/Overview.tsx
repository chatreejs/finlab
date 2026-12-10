import { Card, Col, Progress, Row, Segmented, Space, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { loanTrackerPath } from '../paths';

import BalanceChart from '../components/BalanceChart';
import PaymentBreakdownChart, {
  BreakdownPeriod,
} from '../components/PaymentBreakdownChart';
import RateChart from '../components/RateChart';
import { StatCard } from '@components';
import { useLoanSchedules } from '../useLoanSchedules';
import {
  formatDate,
  formatDuration,
  formatMoney,
  formatMonth,
  formatRate,
} from '@utils';
import { valueAt } from '../amortization';

const { Title, Text } = Typography;

const Overview: React.FC = () => {
  const {
    loan,
    today,
    baseline,
    simulated,
    hasSimulation,
    comparison,
    progress,
  } = useLoanSchedules();
  const [period, setPeriod] = useState<BreakdownPeriod>('year');
  const { details } = loan;
  const money = (value: number) => formatMoney(value, details.currency);

  const currentMonth = dayjs(today).format('YYYY-MM');
  const rate =
    valueAt(loan.mrr, currentMonth) - valueAt(loan.mrrDiscount, currentMonth);
  const paidShare =
    details.openingBalance > 0
      ? (1 - progress.balance / details.openingBalance) * 100
      : 100;
  const last = baseline.rows.at(-1);
  const contractEnd = dayjs(details.firstInstallmentDate).add(
    details.totalInstallments - details.firstInstallmentNo,
    'month',
  );
  const interestLeft = baseline.totalInterest - progress.interestPaid;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          {details.name}
        </Title>
        <Text type="secondary">
          Tracking from installment {details.firstInstallmentNo} on{' '}
          {formatDate(details.firstInstallmentDate)}, as of {formatDate(today)}
        </Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Outstanding principal"
            value={money(progress.balance)}
            description={`${money(progress.principalPaid)} repaid since tracking began`}
            extra={
              <Progress
                percent={Number(paidShare.toFixed(1))}
                size="small"
                style={{ marginTop: 8, marginBottom: 0 }}
              />
            }
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Interest rate now"
            value={formatRate(Math.max(0, rate), 3)}
            description={
              progress.next
                ? `Next: ${money(progress.next.payment)} on ${formatDate(progress.next.date)}`
                : 'No installment left'
            }
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Interest paid"
            value={money(progress.interestPaid)}
            description={`${money(interestLeft)} more to come on the current plan`}
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Projected payoff"
            value={
              baseline.paidOff && last
                ? formatMonth(last.month)
                : 'Not paid off'
            }
            description={
              baseline.paidOff
                ? `${formatDuration(progress.installmentsLeft)} left · contract ends ${contractEnd.format('MMM YYYY')}`
                : 'The installment does not cover the interest'
            }
          />
        </Col>
      </Row>

      <Card
        title="Outstanding principal"
        extra={
          hasSimulation ? (
            <Text type="secondary">
              Simulation saves{' '}
              <Text strong>{money(comparison.interestSaved)}</Text> and{' '}
              <Text strong>{formatDuration(comparison.monthsSaved)}</Text> ·{' '}
              <Link to={loanTrackerPath('simulator')}>Open simulator</Link>
            </Text>
          ) : (
            <Link to={loanTrackerPath('simulator')}>
              Simulate extra payments
            </Link>
          )
        }
      >
        <BalanceChart
          baseline={baseline}
          simulated={hasSimulation ? simulated : undefined}
          openingBalance={details.openingBalance}
          firstInstallmentDate={details.firstInstallmentDate}
          currency={details.currency}
          today={today}
        />
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Card
            title="Where the payments go"
            extra={
              <Segmented<BreakdownPeriod>
                size="small"
                value={period}
                onChange={setPeriod}
                options={[
                  { label: 'Yearly', value: 'year' },
                  { label: 'Monthly', value: 'month' },
                ]}
              />
            }
          >
            <PaymentBreakdownChart
              schedule={baseline}
              currency={details.currency}
              period={period}
              today={today}
            />
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card
            title="Interest rate"
            extra={<Link to={loanTrackerPath('settings')}>Edit rates</Link>}
          >
            <RateChart schedule={baseline} today={today} height={360} />
          </Card>
        </Col>
      </Row>
    </Space>
  );
};

export default Overview;
