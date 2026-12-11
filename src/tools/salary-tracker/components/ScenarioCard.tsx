import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Space,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useDispatch } from 'react-redux';
import styled from 'styled-components';

import { AppDispatch } from '@config';
import { IScenario } from '../interfaces';
import {
  removePromotion,
  removeScenario,
  updateScenario,
  upsertPromotion,
} from '../slice';

const { Text } = Typography;

const Swatch = styled.span<{ $color: string }>`
  display: inline-block;
  flex: none;
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: ${({ $color }) => $color};
`;

interface ScenarioCardProps {
  scenario: IScenario;
  color: string;
  canRemove: boolean;
}

/** Edits one scenario's raise, bonus and promotions. Changes save at once. */
const ScenarioCard: React.FC<ScenarioCardProps> = ({
  scenario,
  color,
  canRemove,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const update = (changes: Partial<Omit<IScenario, 'id' | 'promotions'>>) =>
    dispatch(updateScenario({ id: scenario.id, changes }));

  const addPromotion = () => {
    const last = scenario.promotions.at(-1)?.month;
    const month = (last ? dayjs(`${last}-01`) : dayjs())
      .add(2, 'year')
      .startOf('year')
      .format('YYYY-MM');
    dispatch(upsertPromotion(scenario.id, { month, raise: 15 }));
  };

  return (
    <Card
      size="small"
      style={{ height: '100%' }}
      title={
        <Space>
          <Swatch $color={color} />
          <Input
            variant="borderless"
            value={scenario.name}
            aria-label="Scenario name"
            onChange={(event) => update({ name: event.target.value })}
            onBlur={(event) => {
              if (!event.target.value.trim()) update({ name: 'Scenario' });
            }}
            style={{ fontWeight: 600, padding: 0 }}
          />
        </Space>
      }
      extra={
        canRemove && (
          <Popconfirm
            title={`Delete ${scenario.name}?`}
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => dispatch(removeScenario(scenario.id))}
          >
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Delete ${scenario.name}`}
            />
          </Popconfirm>
        )
      }
    >
      <Form layout="vertical" component="div">
        <Space size="middle" wrap>
          <Form.Item label="Yearly raise" style={{ marginBottom: 12 }}>
            <InputNumber
              min={-50}
              max={100}
              step={0.5}
              precision={2}
              suffix="%"
              value={scenario.annualRaise}
              onChange={(value) => update({ annualRaise: value ?? 0 })}
              style={{ width: 120 }}
            />
          </Form.Item>
          <Form.Item label="Yearly bonus" style={{ marginBottom: 12 }}>
            <InputNumber
              min={0}
              max={24}
              step={0.5}
              precision={2}
              suffix="months"
              value={scenario.bonusMonths}
              onChange={(value) => update({ bonusMonths: value ?? 0 })}
              style={{ width: 140 }}
            />
          </Form.Item>
        </Space>
      </Form>
      <Text type="secondary">Promotions (on top of the yearly raise)</Text>
      <Space direction="vertical" style={{ width: '100%', marginTop: 8 }}>
        {scenario.promotions.map((promotion) => (
          <Space key={promotion.id} wrap>
            <DatePicker
              picker="month"
              format="MMM YYYY"
              allowClear={false}
              size="small"
              aria-label="Promotion month"
              value={dayjs(`${promotion.month}-01`)}
              onChange={(value) =>
                dispatch(
                  upsertPromotion(scenario.id, {
                    ...promotion,
                    month: value.format('YYYY-MM'),
                  }),
                )
              }
            />
            <InputNumber
              size="small"
              min={0}
              max={200}
              precision={2}
              prefix="+"
              suffix="%"
              aria-label="Promotion raise"
              value={promotion.raise}
              onChange={(value) =>
                dispatch(
                  upsertPromotion(scenario.id, {
                    ...promotion,
                    raise: value ?? 0,
                  }),
                )
              }
              style={{ width: 110 }}
            />
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              aria-label="Delete promotion"
              onClick={() =>
                dispatch(
                  removePromotion({
                    scenarioId: scenario.id,
                    id: promotion.id,
                  }),
                )
              }
            />
          </Space>
        ))}
        <Button
          size="small"
          type="dashed"
          icon={<PlusOutlined />}
          onClick={addPromotion}
        >
          Add promotion
        </Button>
      </Space>
    </Card>
  );
};

export default ScenarioCard;
