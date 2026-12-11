import {
  PlusOutlined,
  SafetyOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  InputNumber,
  Row,
  Segmented,
  Select,
  Space,
  Table,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';

import { scenarioColor } from '../colors';
import ProjectionChart, {
  ProjectionMeasure,
} from '../components/ProjectionChart';
import ScenarioCard from '../components/ScenarioCard';
import { IProjectedYear } from '../interfaces';
import { salaryTrackerPath } from '../paths';
import { annualGrowth, monthsBetween } from '../salary';
import { addScenario, MAX_SCENARIOS, updateSimulation } from '../slice';
import { useSalaryTracker } from '../useSalaryTracker';
import { StatCard } from '@components';
import { AppDispatch } from '@config';
import { formatMoney } from '@utils';

const { Title, Text } = Typography;

const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  label: dayjs().month(index).format('MMMM'),
  value: index + 1,
}));

type Money = 'nominal' | 'real';

const Simulator: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { currency, simulation, scenarios, projections, currentSalary, today } =
    useSalaryTracker();
  const [money, setMoney] = useState<Money>('nominal');
  const [measure, setMeasure] = useState<ProjectionMeasure>('salary');
  const real = money === 'real';
  const format = (value: number) =>
    formatMoney(value, currency).replace(/\.\d+$/, '');
  const lastYear = Number(today.slice(0, 4)) + simulation.years;

  const yearRows = projections[0].years.map((year, index) => ({
    year: year.year,
    values: projections.map((p) => p.years[index]),
  }));
  const yearValue = (year: IProjectedYear) => (real ? year.real : year.total);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          Salary simulator
        </Title>
        <Text type="secondary">
          Project your salary and bonus to {lastYear} under different raise,
          bonus and promotion scenarios, starting from today’s salary.
        </Text>
      </div>

      {currentSalary === 0 && (
        <Alert
          type="info"
          showIcon
          message="No current salary"
          description={
            <>
              Scenarios start from the salary you earn now.{' '}
              <Link to={salaryTrackerPath('history')}>
                Record it in History
              </Link>{' '}
              first.
            </>
          }
        />
      )}

      <Card title="Assumptions" size="small">
        <Form layout="vertical" component="div">
          <Space size="large" wrap>
            <Form.Item label="Years ahead" style={{ marginBottom: 0 }}>
              <InputNumber
                min={1}
                max={40}
                precision={0}
                value={simulation.years}
                onChange={(years) =>
                  years && dispatch(updateSimulation({ years }))
                }
                style={{ width: 100 }}
              />
            </Form.Item>
            <Form.Item
              label="Raise takes effect in"
              style={{ marginBottom: 0 }}
            >
              <Select
                value={simulation.raiseMonth}
                options={MONTHS}
                onChange={(raiseMonth: number) =>
                  dispatch(updateSimulation({ raiseMonth }))
                }
                style={{ width: 140 }}
              />
            </Form.Item>
            <Form.Item label="Bonus paid in" style={{ marginBottom: 0 }}>
              <Select
                value={simulation.bonusMonth}
                options={MONTHS}
                onChange={(bonusMonth: number) =>
                  dispatch(updateSimulation({ bonusMonth }))
                }
                style={{ width: 140 }}
              />
            </Form.Item>
            <Form.Item label="Inflation per year" style={{ marginBottom: 0 }}>
              <InputNumber
                min={0}
                max={50}
                step={0.5}
                precision={2}
                suffix="%"
                value={simulation.inflation}
                onChange={(inflation) =>
                  dispatch(updateSimulation({ inflation: inflation ?? 0 }))
                }
                style={{ width: 120 }}
              />
            </Form.Item>
            <Form.Item
              label="High inflation (risk)"
              tooltip="The top of the gray band on the salary chart: the salary you would need if prices rose this fast."
              style={{ marginBottom: 0 }}
            >
              <InputNumber
                min={0}
                max={50}
                step={0.5}
                precision={2}
                suffix="%"
                value={simulation.highInflation}
                onChange={(highInflation) =>
                  dispatch(
                    updateSimulation({ highInflation: highInflation ?? 0 }),
                  )
                }
                style={{ width: 120 }}
              />
            </Form.Item>
          </Space>
        </Form>
      </Card>

      <Row gutter={[16, 16]}>
        {scenarios.map((scenario, index) => (
          <Col key={scenario.id} xs={24} md={12} xl={8} xxl={6}>
            <ScenarioCard
              scenario={scenario}
              color={scenarioColor(index)}
              canRemove={scenarios.length > 1}
            />
          </Col>
        ))}
        {scenarios.length < MAX_SCENARIOS && (
          <Col xs={24} md={12} xl={8} xxl={6}>
            <Button
              type="dashed"
              block
              icon={<PlusOutlined />}
              style={{ height: '100%', minHeight: 120 }}
              onClick={() =>
                dispatch(
                  addScenario({
                    name: `Scenario ${scenarios.length + 1}`,
                    annualRaise: 3,
                    bonusMonths: 1,
                    promotions: [],
                  }),
                )
              }
            >
              Add scenario
            </Button>
          </Col>
        )}
      </Row>

      <Segmented<Money>
        value={money}
        onChange={setMoney}
        options={[
          { label: 'Future money', value: 'nominal' },
          { label: 'Today’s money', value: 'real' },
        ]}
      />

      <Row gutter={[16, 16]}>
        {scenarios.map((scenario, index) => {
          const projection = projections[index];
          const finalDeflator = projection.months.at(-1)?.deflator ?? 1;
          // Above this inflation rate, the scenario's salary loses buying power
          const breakEven = annualGrowth(
            currentSalary,
            projection.finalSalary,
            monthsBetween(today, `${lastYear}-12`),
          );
          const behind = breakEven < simulation.inflation;
          return (
            <Col key={scenario.id} xs={24} sm={12} xl={6}>
              <StatCard
                title={
                  <Space size={6}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 10,
                        height: 10,
                        borderRadius: 2,
                        background: scenarioColor(index),
                      }}
                    />
                    {scenario.name}
                  </Space>
                }
                value={format(
                  real ? projection.futureReal : projection.futureTotal,
                )}
                description={`Earned from next month to Dec ${lastYear} · then ${format(
                  projection.finalSalary / (real ? finalDeflator : 1),
                )} a month`}
                extra={
                  currentSalary > 0 && (
                    <div style={{ marginTop: 6, fontSize: 13 }}>
                      <Text type={behind ? 'danger' : 'secondary'}>
                        {behind ? <WarningOutlined /> : <SafetyOutlined />}{' '}
                        Keeps up with inflation up to{' '}
                        <Text strong type={behind ? 'danger' : undefined}>
                          {breakEven.toFixed(1)}%
                        </Text>{' '}
                        a year
                        {behind &&
                          `, below the ${simulation.inflation}% expected`}
                      </Text>
                    </div>
                  )
                }
              />
            </Col>
          );
        })}
      </Row>

      <Card
        title={
          measure === 'salary' ? 'Monthly salary' : 'Total earned from today'
        }
        extra={
          <Segmented<ProjectionMeasure>
            size="small"
            value={measure}
            onChange={setMeasure}
            options={[
              { label: 'Salary', value: 'salary' },
              { label: 'Total earned', value: 'cumulative' },
            ]}
          />
        }
      >
        <ProjectionChart
          scenarios={scenarios}
          projections={projections}
          measure={measure}
          real={real}
          currency={currency}
          currentSalary={currentSalary}
          today={today}
          inflation={simulation.inflation}
          highInflation={simulation.highInflation}
        />
      </Card>

      <Card title="Earned per year">
        <Table
          size="small"
          rowKey="year"
          dataSource={yearRows}
          pagination={false}
          scroll={{ x: 'max-content' }}
          columns={[
            {
              title: 'Year',
              dataIndex: 'year',
              render: (year: number) =>
                year === Number(today.slice(0, 4)) ? (
                  <Text>
                    {year} <Text type="secondary">(part recorded)</Text>
                  </Text>
                ) : (
                  year
                ),
            },
            ...scenarios.map((scenario, index) => ({
              title: scenario.name,
              key: scenario.id,
              align: 'right' as const,
              render: (_: unknown, row: (typeof yearRows)[number]) =>
                format(yearValue(row.values[index])),
            })),
          ]}
        />
        <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>
          Before tax. The current year adds what you have recorded so far to the
          projected rest of the year.
        </Text>
      </Card>
    </Space>
  );
};

export default Simulator;
