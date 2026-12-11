import { Button, Card, Col, Empty, Row, Space, Table, Typography } from 'antd';
import { Link, useNavigate } from 'react-router-dom';

import SalaryChart from '../components/SalaryChart';
import YearlyIncomeChart from '../components/YearlyIncomeChart';
import { IRaise } from '../interfaces';
import { salaryTrackerPath } from '../paths';
import { annualGrowth, bonusInMonths, monthsBetween } from '../salary';
import { useSalaryTracker } from '../useSalaryTracker';
import { StatCard } from '@components';
import { formatDuration, formatMoney, formatMonth } from '@utils';

const { Title, Text } = Typography;

const formatChange = (percent: number): string =>
  `${percent >= 0 ? '+' : ''}${percent.toFixed(1)}%`;

const Overview: React.FC = () => {
  const navigate = useNavigate();
  const {
    currency,
    salaries,
    bonuses,
    today,
    months,
    years,
    raises,
    currentSalary,
  } = useSalaryTracker();
  const money = (value: number) => formatMoney(value, currency);

  if (salaries.length === 0) {
    return (
      <Card>
        <Empty
          description="Record your salary, and each raise since, to see how it has grown."
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Button
            type="primary"
            onClick={() => void navigate(salaryTrackerPath('history'))}
          >
            Add your salary
          </Button>
        </Empty>
      </Card>
    );
  }

  const pastSalaries = salaries.filter((e) => e.from <= today);
  const first = pastSalaries[0] ?? salaries[0];
  const current = pastSalaries.at(-1);
  const lastRaise = raises.filter((r) => r.from <= today).at(-1);
  const growthMonths = monthsBetween(first.from, today);
  const growth = annualGrowth(first.amount, currentSalary, growthMonths);
  const thisYear = years.find((y) => y.year === Number(today.slice(0, 4)));
  const lastYear = years.find((y) => y.year === Number(today.slice(0, 4)) - 1);
  const lastBonus = bonuses.filter((b) => b.month <= today).at(-1);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          Salary and bonus
        </Title>
        <Text type="secondary">
          Recorded since {formatMonth(first.from)}, as of {formatMonth(today)}
        </Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Monthly salary now"
            value={money(currentSalary)}
            description={
              current
                ? lastRaise
                  ? `${formatChange(lastRaise.change)} in ${formatMonth(lastRaise.from)}`
                  : `Since ${formatMonth(current.from)}`
                : `Starts ${formatMonth(first.from)}`
            }
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Growth per year"
            value={growthMonths >= 12 ? formatChange(growth) : '–'}
            description={
              growthMonths >= 12
                ? `From ${money(first.amount)} over ${formatDuration(growthMonths)}`
                : 'Needs a year of history'
            }
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title={`Earned in ${today.slice(0, 4)} so far`}
            value={money(thisYear?.total ?? 0)}
            description={
              lastYear
                ? `${money(lastYear.total)} in ${lastYear.year}`
                : 'Salary plus bonuses'
            }
          />
        </Col>
        <Col xs={24} sm={12} xl={6}>
          <StatCard
            title="Last bonus"
            value={lastBonus ? money(lastBonus.amount) : '–'}
            description={
              lastBonus
                ? `${bonusInMonths(salaries, lastBonus).toFixed(1)} months of salary · ${formatMonth(lastBonus.month)}`
                : 'No bonus recorded'
            }
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card
            title="Monthly salary"
            extra={<Link to={salaryTrackerPath('history')}>Edit history</Link>}
          >
            <SalaryChart months={months} currency={currency} />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card
            title="Earned per year"
            extra={
              <Link to={salaryTrackerPath('simulator')}>Project ahead</Link>
            }
          >
            <YearlyIncomeChart years={years} currency={currency} />
          </Card>
        </Col>
      </Row>

      <Card title="Salary changes">
        <Table<IRaise>
          size="small"
          rowKey="id"
          dataSource={[...raises].reverse()}
          pagination={false}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'No change after the first salary yet' }}
          columns={[
            {
              title: 'Month',
              dataIndex: 'from',
              render: (from: string) => formatMonth(from),
            },
            {
              title: 'From',
              dataIndex: 'previous',
              align: 'right',
              render: money,
            },
            {
              title: 'To',
              dataIndex: 'amount',
              align: 'right',
              render: money,
            },
            {
              title: 'Change',
              dataIndex: 'change',
              align: 'right',
              render: (change: number) => (
                <Text type={change < 0 ? 'danger' : undefined} strong>
                  {formatChange(change)}
                </Text>
              ),
            },
            {
              title: 'After',
              dataIndex: 'monthsSince',
              align: 'right',
              render: (monthsSince: number) => formatDuration(monthsSince),
            },
            {
              title: 'Note',
              dataIndex: 'note',
              render: (note?: string) =>
                note ?? <Text type="secondary">–</Text>,
            },
          ]}
        />
      </Card>
    </Space>
  );
};

export default Overview;
