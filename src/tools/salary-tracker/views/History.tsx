import { Col, Form, Row, Select, Space, Typography } from 'antd';
import { useDispatch } from 'react-redux';

import EntryEditor, { IEntry } from '../components/EntryEditor';
import { AppDispatch } from '@config';
import { bonusInMonths, listRaises } from '../salary';
import {
  removeBonus,
  removeSalary,
  setCurrency,
  upsertBonus,
  upsertSalary,
} from '../slice';
import { useSalaryTracker } from '../useSalaryTracker';
import { CURRENCIES } from '@utils';

const { Title, Text } = Typography;

const History: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { currency, salaries, bonuses } = useSalaryTracker();
  const changes = new Map(listRaises(salaries).map((r) => [r.id, r.change]));

  const salaryEntries: IEntry[] = salaries.map(({ from, ...rest }) => ({
    ...rest,
    month: from,
  }));

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            History
          </Title>
          <Text type="secondary">
            Record each salary change and each bonus. Everything stays in this
            browser.
          </Text>
        </div>
        <Form.Item label="Currency" style={{ margin: 0 }}>
          <Select
            value={currency}
            onChange={(value: string) => dispatch(setCurrency(value))}
            options={CURRENCIES.map((code) => ({ label: code, value: code }))}
            style={{ width: 100 }}
          />
        </Form.Item>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} xxl={12}>
          <EntryEditor
            title="Salary changes"
            description="Your monthly base salary before tax, from the month it took effect. Add your first salary, then a row for each raise, promotion or new job."
            entries={salaryEntries}
            currency={currency}
            amountLabel="Monthly salary"
            emptyText="No salary recorded yet"
            extraColumns={[
              {
                title: 'Change',
                key: 'change',
                align: 'right',
                render: (_, entry) => {
                  const change = changes.get(entry.id);
                  return change === undefined ? (
                    <Text type="secondary">Start</Text>
                  ) : (
                    `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`
                  );
                },
              },
            ]}
            onSave={({ month, ...rest }) =>
              dispatch(upsertSalary({ ...rest, from: month }))
            }
            onRemove={(id) => dispatch(removeSalary(id))}
          />
        </Col>
        <Col xs={24} xxl={12}>
          <EntryEditor
            title="Bonuses"
            description="Each bonus before tax, in the month it was paid."
            entries={bonuses}
            currency={currency}
            amountLabel="Bonus"
            emptyText="No bonus recorded yet"
            extraColumns={[
              {
                title: 'Months of salary',
                key: 'months',
                align: 'right',
                render: (_, bonus) => {
                  const ratio = bonusInMonths(salaries, bonus);
                  return ratio > 0 ? (
                    ratio.toFixed(2)
                  ) : (
                    <Text type="secondary">–</Text>
                  );
                },
              },
            ]}
            onSave={(bonus) => dispatch(upsertBonus(bonus))}
            onRemove={(id) => dispatch(removeBonus(id))}
          />
        </Col>
      </Row>
    </Space>
  );
};

export default History;
