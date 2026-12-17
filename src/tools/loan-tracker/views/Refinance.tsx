import { PlusOutlined, PlusSquareOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';

import { StatCard } from '@components';
import { AppDispatch } from '@config';
import { formatDuration, formatMoney, formatMonth, formatRate } from '@utils';
import { threeYearRates, valueAt } from '../amortization';
import NetSavingsChart from '../components/NetSavingsChart';
import OfferCard from '../components/OfferCard';
import OffersBalanceChart from '../components/OffersBalanceChart';
import { RefinanceKind } from '../interfaces';
import { loanTrackerPath } from '../paths';
import { KIND_LABELS, MAX_OFFERS, newOffer, offerToPlan } from '../refinance';
import { addPlan, upsertRefinanceOffer } from '../slice';
import { IOfferSummary, useRefinance } from '../useRefinance';

const { Title, Text } = Typography;

const Swatch = styled.span<{ $color: string }>`
  display: inline-block;
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: ${({ $color }) => $color};
`;

const Signed = styled(Text)<{ $value: number }>`
  font-weight: 600;
  color: ${({ $value }) =>
    $value > 0 ? '#008a17' : $value < 0 ? '#d4380d' : 'inherit'};
`;

const Refinance: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { loan, today, baseline, offers, currentColor } = useRefinance();
  const { currency } = loan.details;
  const money = (value: number) => formatMoney(value, currency);
  const payoff = (date?: string) =>
    date ? formatMonth(date.slice(0, 7)) : 'Not paid off';

  const shown = offers.filter((o) => o.offer.enabled && !o.error);
  const best = shown.reduce<IOfferSummary | undefined>(
    (top, o) => (!top || o.netSavings > top.netSavings ? o : top),
    undefined,
  );
  const currentThreeYear = threeYearRates(loan);

  const add = (kind: RefinanceKind) => {
    const count = offers.filter((o) => o.offer.kind === kind).length + 1;
    dispatch(
      upsertRefinanceOffer(
        newOffer(loan, baseline, kind, today, `${KIND_LABELS[kind]} ${count}`),
      ),
    );
  };

  const apply = (summary: IOfferSummary) => {
    const plan = offerToPlan(loan, summary);
    if (!plan) return;
    dispatch(addPlan(plan));
    void message.success(`Made “${plan.details.name}” and opened it`);
    void navigate(loanTrackerPath());
  };

  const full = offers.length >= MAX_OFFERS;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space
        align="start"
        style={{ width: '100%', justifyContent: 'space-between' }}
        wrap
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            Refinance and retention
          </Title>
          <Text type="secondary">
            Compare offers from your bank (retention) or a new bank (refinance)
            with the current plan, including the cost of switching.
          </Text>
        </div>
        <Space wrap>
          <Tooltip title={full ? `Up to ${MAX_OFFERS} offers` : undefined}>
            <Button
              icon={<PlusOutlined />}
              disabled={full}
              onClick={() => add('retention')}
            >
              Retention offer
            </Button>
          </Tooltip>
          <Tooltip title={full ? `Up to ${MAX_OFFERS} offers` : undefined}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              disabled={full}
              onClick={() => add('refinance')}
            >
              Refinance offer
            </Button>
          </Tooltip>
        </Space>
      </Space>

      {offers.length === 0 ? (
        <Card>
          <Empty description="No offers yet. Add a retention or refinance offer to compare it with the current plan." />
        </Card>
      ) : (
        <>
          {best ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12} xl={6}>
                <StatCard
                  title="Best offer"
                  value={best.offer.name}
                  description={`${KIND_LABELS[best.offer.kind]} from ${formatMonth(best.offer.switchMonth)}`}
                />
              </Col>
              <Col xs={24} sm={12} xl={6}>
                <StatCard
                  title="Net savings"
                  value={money(best.netSavings)}
                  description={`${money(best.interestSaved)} interest saved − ${money(best.costs.total)} costs`}
                />
              </Col>
              <Col xs={24} sm={12} xl={6}>
                <StatCard
                  title="Break-even"
                  value={
                    best.breakEven
                      ? formatMonth(best.breakEven.slice(0, 7))
                      : 'Never'
                  }
                  description="When the interest saved covers the costs"
                />
              </Col>
              <Col xs={24} sm={12} xl={6}>
                <StatCard
                  title="Payoff"
                  value={payoff(best.payoff)}
                  description={`Current plan: ${payoff(
                    baseline.paidOff ? baseline.rows.at(-1)?.date : undefined,
                  )}`}
                />
              </Col>
            </Row>
          ) : (
            <Alert
              type="info"
              showIcon
              message="No offer to compare"
              description="Switch an offer on, or fix its switch month, to see it in the comparison."
            />
          )}

          <Card title="Comparison">
            <Table<IOfferSummary | 'current'>
              size="small"
              pagination={false}
              scroll={{ x: 960 }}
              rowKey={(row) => (row === 'current' ? 'current' : row.offer.id)}
              dataSource={['current', ...shown]}
              columns={[
                {
                  title: 'Offer',
                  key: 'name',
                  render: (_, row) =>
                    row === 'current' ? (
                      <Space>
                        <Swatch $color={currentColor} />
                        <Text strong>Current plan</Text>
                      </Space>
                    ) : (
                      <Space>
                        <Swatch $color={row.color} />
                        <Text strong>{row.offer.name}</Text>
                        <Tag
                          color={
                            row.offer.kind === 'refinance' ? 'purple' : 'blue'
                          }
                        >
                          {KIND_LABELS[row.offer.kind]}
                        </Tag>
                      </Space>
                    ),
                },
                {
                  title: 'Switch',
                  key: 'switch',
                  render: (_, row) =>
                    row === 'current'
                      ? '—'
                      : formatMonth(row.offer.switchMonth),
                },
                {
                  title: '3-year avg rate',
                  key: 'rate',
                  align: 'right',
                  render: (_, row) =>
                    formatRate(
                      row === 'current'
                        ? currentThreeYear.average
                        : (row.threeYear?.average ?? 0),
                      3,
                    ),
                },
                {
                  title: 'Costs',
                  key: 'costs',
                  align: 'right',
                  render: (_, row) =>
                    row === 'current' ? '—' : money(row.costs.total),
                },
                {
                  title: 'Total interest',
                  key: 'interest',
                  align: 'right',
                  render: (_, row) =>
                    money(
                      row === 'current'
                        ? baseline.totalInterest
                        : (row.schedule?.totalInterest ?? 0),
                    ),
                },
                {
                  title: 'Interest saved',
                  key: 'saved',
                  align: 'right',
                  render: (_, row) =>
                    row === 'current' ? '—' : money(row.interestSaved),
                },
                {
                  title: 'Net savings',
                  key: 'net',
                  align: 'right',
                  render: (_, row) =>
                    row === 'current' ? (
                      '—'
                    ) : (
                      <Signed $value={row.netSavings}>
                        {money(row.netSavings)}
                      </Signed>
                    ),
                },
                {
                  title: 'Break-even',
                  key: 'breakEven',
                  render: (_, row) =>
                    row === 'current'
                      ? '—'
                      : row.breakEven
                        ? formatMonth(row.breakEven.slice(0, 7))
                        : 'Never',
                },
                {
                  title: 'Payoff',
                  key: 'payoff',
                  render: (_, row) =>
                    row === 'current' ? (
                      payoff(
                        baseline.paidOff
                          ? baseline.rows.at(-1)?.date
                          : undefined,
                      )
                    ) : (
                      <Space direction="vertical" size={0}>
                        <Text>{payoff(row.payoff)}</Text>
                        {row.monthsSaved !== 0 && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {row.monthsSaved > 0
                              ? `${formatDuration(row.monthsSaved)} sooner`
                              : `${formatDuration(-row.monthsSaved)} later`}
                          </Text>
                        )}
                      </Space>
                    ),
                },
                {
                  key: 'actions',
                  align: 'right',
                  width: 56,
                  render: (_, row) =>
                    row !== 'current' && (
                      <Tooltip title="Apply as new plan">
                        <Button
                          type="text"
                          size="small"
                          icon={<PlusSquareOutlined />}
                          aria-label={`Apply ${row.offer.name} as new plan`}
                          onClick={() => apply(row)}
                        />
                      </Tooltip>
                    ),
                },
              ]}
            />
            <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
              Both use the current plan without simulated extra payments; actual
              extra payments carry over. Net savings are the interest saved
              minus every cost, whether paid in cash or added to the loan.
            </Text>
          </Card>

          {shown.length > 0 && (
            <Row gutter={[16, 16]}>
              <Col xs={24} xl={12}>
                <Card title="Net savings over time">
                  <NetSavingsChart
                    offers={shown}
                    currency={currency}
                    today={today}
                  />
                </Card>
              </Col>
              <Col xs={24} xl={12}>
                <Card title="Outstanding principal">
                  <OffersBalanceChart
                    baseline={baseline}
                    currentColor={currentColor}
                    offers={shown}
                    currency={currency}
                    today={today}
                  />
                </Card>
              </Col>
            </Row>
          )}

          <Row gutter={[16, 16]}>
            {offers.map((summary) => (
              <Col key={summary.offer.id} xs={24} lg={12} xxl={8}>
                <OfferCard
                  summary={summary}
                  baseline={baseline}
                  currency={currency}
                  currentInstallment={valueAt(
                    loan.installment,
                    summary.offer.switchMonth,
                  )}
                  onApply={apply}
                />
              </Col>
            ))}
          </Row>
        </>
      )}
    </Space>
  );
};

export default Refinance;
