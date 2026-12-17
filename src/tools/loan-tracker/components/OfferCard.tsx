import { DeleteOutlined, PlusSquareOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Input,
  InputNumber,
  Popconfirm,
  Segmented,
  Space,
  Switch,
  Tooltip,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useDispatch } from 'react-redux';
import styled from 'styled-components';

import { AppDispatch } from '@config';
import { formatMoney, formatMonth, formatRate } from '@utils';
import {
  IPromotionYear,
  IRefinanceCost,
  IRefinanceOffer,
  ISchedule,
  PromotionRateKind,
  RefinanceCostKey,
  RefinanceKind,
} from '../interfaces';
import { COST_LABELS, KIND_LABELS, OFFER_COSTS } from '../refinance';
import {
  removeRefinanceOffer,
  toggleRefinanceOffer,
  upsertRefinanceOffer,
} from '../slice';
import { IOfferSummary } from '../useRefinance';

const { Text } = Typography;

const Swatch = styled.span<{ $color: string }>`
  display: inline-block;
  flex: none;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: ${({ $color }) => $color};
`;

const Field = styled.div`
  display: grid;
  grid-template-columns: 150px 1fr;
  align-items: center;
  /* Controls keep their own width instead of stretching across the column */
  justify-items: start;
  gap: 8px;
  margin-bottom: 8px;
`;

const Section = styled(Text)`
  display: block;
  margin: 12px 0 8px;
  font-weight: 600;
`;

interface OfferCardProps {
  summary: IOfferSummary;
  baseline: ISchedule;
  currency: string;
  /** The plan's installment in the switch month, which the offer keeps unless it sets its own */
  currentInstallment: number;
  onApply: (summary: IOfferSummary) => void;
}

/** Edits one refinance or retention offer. Changes save at once. */
const OfferCard: React.FC<OfferCardProps> = ({
  summary,
  baseline,
  currency,
  currentInstallment,
  onApply,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const { offer, color, costs, error } = summary;
  const money = (value: number) => formatMoney(value, currency);
  const update = (changes: Partial<IRefinanceOffer>) =>
    dispatch(upsertRefinanceOffer({ ...offer, ...changes }));

  const updateYear = (index: number, changes: Partial<IPromotionYear>) => {
    const years = [...offer.years] as IRefinanceOffer['years'];
    years[index] = { ...years[index], ...changes };
    update({ years });
  };

  const updateCost = (
    key: RefinanceCostKey,
    changes: Partial<IRefinanceCost>,
  ) =>
    update({
      costs: { ...offer.costs, [key]: { ...offer.costs[key], ...changes } },
    });

  const firstMonth = baseline.rows[0]?.month;
  const lastMonth = baseline.rows.at(-1)?.month;
  const costAmount = (key: RefinanceCostKey) =>
    costs.items.find((item) => item.key === key)?.amount ?? 0;

  return (
    <Card
      size="small"
      style={{ height: '100%', opacity: offer.enabled ? 1 : 0.6 }}
      title={
        <Space>
          <Swatch $color={color} />
          <Input
            variant="borderless"
            value={offer.name}
            aria-label="Offer name"
            onChange={(event) => update({ name: event.target.value })}
            onBlur={(event) => {
              if (!event.target.value.trim()) update({ name: 'Offer' });
            }}
            style={{ fontWeight: 600, padding: 0 }}
          />
        </Space>
      }
      extra={
        <Space size={4}>
          <Tooltip title={offer.enabled ? 'Shown in the comparison' : 'Hidden'}>
            <Switch
              size="small"
              checked={offer.enabled}
              onChange={() => dispatch(toggleRefinanceOffer(offer.id))}
              aria-label="Show in the comparison"
            />
          </Tooltip>
          <Tooltip title="Apply as new plan">
            <Button
              type="text"
              size="small"
              icon={<PlusSquareOutlined />}
              aria-label="Apply as new plan"
              disabled={!!error}
              onClick={() => onApply(summary)}
            />
          </Tooltip>
          <Popconfirm
            title={`Delete ${offer.name}?`}
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => dispatch(removeRefinanceOffer(offer.id))}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${offer.name}`}
            />
          </Popconfirm>
        </Space>
      }
    >
      <Field>
        <Text type="secondary">Type</Text>
        <Segmented<RefinanceKind>
          size="small"
          value={offer.kind}
          onChange={(kind) => update({ kind })}
          options={(['retention', 'refinance'] as const).map((value) => ({
            label: KIND_LABELS[value],
            value,
          }))}
        />
      </Field>
      <Field>
        <Text type="secondary">Switch month</Text>
        <DatePicker
          picker="month"
          format="MMM YYYY"
          size="small"
          allowClear={false}
          aria-label="Switch month"
          value={dayjs(`${offer.switchMonth}-01`)}
          disabledDate={(date) => {
            const month = date.format('YYYY-MM');
            return (
              (!!firstMonth && month < firstMonth) ||
              (!!lastMonth && month > lastMonth)
            );
          }}
          onChange={(value) => update({ switchMonth: value.format('YYYY-MM') })}
          style={{ width: 140 }}
        />
      </Field>
      {offer.kind === 'refinance' && (
        <Field>
          <Text type="secondary">New bank MRR</Text>
          <InputNumber
            size="small"
            min={0}
            step={0.025}
            precision={4}
            suffix="%"
            aria-label="New bank's MRR"
            value={offer.mrr}
            onChange={(value) => update({ mrr: value ?? 0 })}
            style={{ width: 140 }}
          />
        </Field>
      )}

      <Section>Rates</Section>
      {offer.years.map((year, index) => (
        <Field key={index}>
          <Text type="secondary">Year {index + 1}</Text>
          <Space size={4} wrap>
            <Segmented<PromotionRateKind>
              size="small"
              value={year.kind}
              onChange={(kind) => updateYear(index, { kind })}
              options={[
                { label: 'Fixed', value: 'fixed' },
                { label: 'MRR −', value: 'mrrDiscount' },
              ]}
            />
            <InputNumber
              size="small"
              min={0}
              step={year.kind === 'fixed' ? 0.05 : 0.025}
              precision={4}
              suffix="%"
              aria-label={`Year ${index + 1} ${
                year.kind === 'fixed' ? 'fixed rate' : 'MRR discount'
              }`}
              value={year.value}
              onChange={(value) => updateYear(index, { value: value ?? 0 })}
              style={{ width: 120 }}
            />
          </Space>
        </Field>
      ))}
      <Field>
        <Text type="secondary">After year 3</Text>
        <InputNumber
          size="small"
          min={0}
          step={0.025}
          precision={4}
          prefix="MRR −"
          suffix="%"
          aria-label="MRR discount after year 3"
          value={offer.mrrDiscountAfter}
          onChange={(value) => update({ mrrDiscountAfter: value ?? 0 })}
          style={{ width: 170 }}
        />
      </Field>
      <Field>
        <Text type="secondary">Installment</Text>
        <InputNumber<number>
          size="small"
          min={0}
          step={100}
          precision={2}
          suffix={currency}
          aria-label="Installment"
          placeholder={`Current: ${currentInstallment.toLocaleString('en-US')}`}
          value={offer.installment ?? null}
          onChange={(value) =>
            update({ installment: value && value > 0 ? value : undefined })
          }
          formatter={(value) =>
            `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
          }
          parser={(value) => Number((value ?? '').replace(/,/g, ''))}
          style={{ width: 200 }}
        />
      </Field>

      <Section>Costs</Section>
      {OFFER_COSTS[offer.kind].map((key) => {
        const cost = offer.costs[key];
        return (
          <Field key={key}>
            <Text type="secondary">{COST_LABELS[key]}</Text>
            <Space size={4} wrap>
              <InputNumber
                size="small"
                min={0}
                step={cost.basis === 'percent' ? 0.25 : 1000}
                precision={2}
                aria-label={COST_LABELS[key]}
                value={cost.value}
                onChange={(value) => updateCost(key, { value: value ?? 0 })}
                style={{ width: 120 }}
              />
              <Segmented<IRefinanceCost['basis']>
                size="small"
                value={cost.basis}
                onChange={(basis) => updateCost(key, { basis })}
                options={[
                  { label: '%', value: 'percent' },
                  { label: currency, value: 'amount' },
                ]}
              />
              <Checkbox
                checked={cost.financed}
                onChange={(event) =>
                  updateCost(key, { financed: event.target.checked })
                }
              >
                Add to loan
              </Checkbox>
              {cost.basis === 'percent' && !error && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  {money(costAmount(key))}
                </Text>
              )}
            </Space>
          </Field>
        );
      })}
      <Text type="secondary" style={{ fontSize: 12 }}>
        Percentages are of the balance at the switch.
      </Text>

      {error ? (
        <Alert
          type="warning"
          showIcon
          message={error}
          style={{ marginTop: 12 }}
        />
      ) : (
        <Space direction="vertical" size={0} style={{ marginTop: 12 }}>
          <Text>
            Balance on {formatMonth(offer.switchMonth)}:{' '}
            <Text strong>{money(summary.balanceAtSwitch)}</Text>
          </Text>
          <Text>
            3-year average rate:{' '}
            <Text strong>{formatRate(summary.threeYear?.average ?? 0, 3)}</Text>
          </Text>
          <Text>
            Costs: <Text strong>{money(costs.total)}</Text>
            {costs.financed > 0 && (
              <Text type="secondary">
                {' '}
                ({money(costs.cash)} cash, {money(costs.financed)} added to the
                loan)
              </Text>
            )}
          </Text>
        </Space>
      )}
    </Card>
  );
};

export default OfferCard;
