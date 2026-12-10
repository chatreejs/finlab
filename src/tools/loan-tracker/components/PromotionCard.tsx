import { GiftOutlined } from '@ant-design/icons';
import {
  Card,
  Col,
  InputNumber,
  Row,
  Segmented,
  Space,
  Switch,
  Table,
  Typography,
} from 'antd';
import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styled from 'styled-components';

import { StatCard } from '@components';
import { AppDispatch, RootState } from '@config';
import { formatRate } from '@utils';
import { threeYearRates } from '../amortization';
import {
  ILoanPromotion,
  IPromotionYear,
  PromotionRateKind,
} from '../interfaces';
import { getActivePlan, setPromotion } from '../slice';

const { Text } = Typography;

const Average = styled.div`
  font-size: 13px;
  color: rgba(0, 0, 0, 0.45);
`;

interface IYearRow {
  index: number;
  year: IPromotionYear;
  average: number;
}

/** A starting point when a plan turns its promotion on for the first time */
const defaultPromotion = (discount: number): ILoanPromotion => ({
  enabled: false,
  years: [
    { kind: 'mrrDiscount', value: discount },
    { kind: 'mrrDiscount', value: discount },
    { kind: 'mrrDiscount', value: discount },
  ],
});

/**
 * The promotion of the first 3 contract years and the 3-year average rate that
 * banks quote. While the promotion is off, the average comes from the timelines.
 */
const PromotionCard: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const plan = useSelector((state: RootState) =>
    getActivePlan(state.loanTracker),
  );
  const promotion =
    plan.promotion ?? defaultPromotion(plan.mrrDiscount[0]?.value ?? 0);
  const rates = useMemo(() => threeYearRates(plan), [plan]);
  // What the promotion would give, to show while it is off
  const withPromotion = useMemo(
    () =>
      threeYearRates({ ...plan, promotion: { ...promotion, enabled: true } }),
    [plan, promotion],
  );
  const shown = promotion.enabled ? rates : withPromotion;

  const save = (next: Partial<ILoanPromotion>) =>
    dispatch(setPromotion({ ...promotion, ...next }));

  const saveYear = (index: number, year: Partial<IPromotionYear>) => {
    const years = [...promotion.years] as ILoanPromotion['years'];
    years[index] = { ...years[index], ...year };
    save({ years });
  };

  const startNo = plan.details.firstInstallmentNo;

  return (
    <Card
      title={
        <Space>
          <GiftOutlined />
          First 3 years promotion
        </Space>
      }
      extra={
        <Space>
          <Text type="secondary">{promotion.enabled ? 'On' : 'Off'}</Text>
          <Switch
            checked={promotion.enabled}
            onChange={(enabled) => save({ enabled })}
            aria-label="Use the promotion"
          />
        </Space>
      }
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        Banks often give a lower rate for the first 3 years. Set each year as a
        fixed rate or as MRR minus a discount. While it is on, it replaces the
        MRR discount for installments 1–36
        {startNo > 36
          ? '; this plan starts after them, so it only changes the averages.'
          : '.'}
      </Text>
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Table<IYearRow>
            size="small"
            rowKey="index"
            pagination={false}
            dataSource={promotion.years.map((year, index) => ({
              index,
              year,
              average: shown.years[index],
            }))}
            columns={[
              {
                title: 'Year',
                key: 'year',
                width: 130,
                render: (_, { index }) => (
                  <Space direction="vertical" size={0}>
                    <Text strong>Year {index + 1}</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      Installments {index * 12 + 1}–{index * 12 + 12}
                    </Text>
                  </Space>
                ),
              },
              {
                title: 'Rate',
                key: 'rate',
                render: (_, { index, year }) => (
                  <Space wrap>
                    <Segmented<PromotionRateKind>
                      size="small"
                      value={year.kind}
                      disabled={!promotion.enabled}
                      onChange={(kind) => saveYear(index, { kind })}
                      options={[
                        { label: 'Fixed', value: 'fixed' },
                        { label: 'MRR −', value: 'mrrDiscount' },
                      ]}
                    />
                    <InputNumber
                      key={`${index}-${year.kind}-${year.value}`}
                      size="small"
                      min={0}
                      step={year.kind === 'fixed' ? 0.05 : 0.025}
                      precision={4}
                      suffix="%"
                      defaultValue={year.value}
                      disabled={!promotion.enabled}
                      aria-label={`Year ${index + 1} ${
                        year.kind === 'fixed' ? 'fixed rate' : 'MRR discount'
                      }`}
                      style={{ width: 120 }}
                      onBlur={(event) => {
                        const value = Number(event.target.value);
                        if (
                          event.target.value !== '' &&
                          !Number.isNaN(value) &&
                          value !== year.value
                        ) {
                          saveYear(index, { value });
                        }
                      }}
                      onPressEnter={(event) =>
                        (event.target as HTMLInputElement).blur()
                      }
                    />
                  </Space>
                ),
              },
              {
                title: 'Average rate',
                key: 'average',
                align: 'right',
                render: (_, { year, average }) => (
                  <Space direction="vertical" size={0} align="end">
                    <Text strong={promotion.enabled}>
                      {formatRate(average, 3)}
                    </Text>
                    {year.kind === 'mrrDiscount' && (
                      <Average>with MRR that year</Average>
                    )}
                  </Space>
                ),
              },
            ]}
          />
        </Col>
        <Col xs={24} xl={8}>
          <StatCard
            title="3-year average rate"
            value={formatRate(rates.average, 3)}
            description={
              promotion.enabled
                ? `Year 1–3: ${rates.years.map((r) => formatRate(r, 2)).join(' · ')}`
                : `Without promotion, from the MRR and discount. With it: ${formatRate(withPromotion.average, 3)}`
            }
          />
        </Col>
      </Row>
    </Card>
  );
};

export default PromotionCard;
