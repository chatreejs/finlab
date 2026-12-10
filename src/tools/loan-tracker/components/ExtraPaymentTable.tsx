import { CheckOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import {
  Button,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { useDispatch } from 'react-redux';

import { AppDispatch } from '@config';
import { IExtraPayment } from '../interfaces';
import {
  markExtraPaymentActual,
  removeExtraPayment,
  toggleExtraPayment,
} from '../slice';
import { formatMoney, formatMonth } from '@utils';

const { Text } = Typography;

interface ExtraPaymentTableProps {
  extraPayments: IExtraPayment[];
  currency: string;
  onEdit: (extraPayment: IExtraPayment) => void;
}

const describeWhen = (extra: IExtraPayment) => {
  if (extra.frequency === 'once') return formatMonth(extra.from);
  return extra.to
    ? `Monthly, ${formatMonth(extra.from)} – ${formatMonth(extra.to)}`
    : `Monthly from ${formatMonth(extra.from)}`;
};

const ExtraPaymentTable: React.FC<ExtraPaymentTableProps> = ({
  extraPayments,
  currency,
  onEdit,
}) => {
  const dispatch = useDispatch<AppDispatch>();

  return (
    <Table<IExtraPayment>
      size="small"
      rowKey="id"
      dataSource={extraPayments}
      pagination={false}
      scroll={{ x: 640 }}
      locale={{ emptyText: 'No extra payments yet' }}
      columns={[
        {
          title: 'On',
          key: 'enabled',
          width: 56,
          render: (_, extra) =>
            extra.kind === 'simulated' ? (
              <Switch
                size="small"
                checked={extra.enabled}
                onChange={() => dispatch(toggleExtraPayment(extra.id))}
                aria-label="Include in simulation"
              />
            ) : (
              <Tooltip title="Actual payments are always counted">
                <Switch size="small" checked disabled />
              </Tooltip>
            ),
        },
        {
          title: 'Type',
          dataIndex: 'kind',
          width: 110,
          filters: [
            { text: 'Simulation', value: 'simulated' },
            { text: 'Actual', value: 'actual' },
          ],
          onFilter: (value, extra) => extra.kind === value,
          render: (kind: IExtraPayment['kind']) =>
            kind === 'simulated' ? (
              <Tag color="cyan">Simulation</Tag>
            ) : (
              <Tag color="blue">Actual</Tag>
            ),
        },
        {
          title: 'When',
          key: 'when',
          render: (_, extra) => (
            <Space direction="vertical" size={0}>
              <Text>{describeWhen(extra)}</Text>
              {extra.note && <Text type="secondary">{extra.note}</Text>}
            </Space>
          ),
        },
        {
          title: 'Amount',
          dataIndex: 'amount',
          align: 'right',
          render: (amount: number) => (
            <Text strong>{formatMoney(amount, currency)}</Text>
          ),
        },
        {
          key: 'actions',
          align: 'right',
          width: 120,
          render: (_, extra) => (
            <Space size={0}>
              {extra.kind === 'simulated' && (
                <Tooltip title="Mark as actual">
                  <Button
                    type="text"
                    size="small"
                    icon={<CheckOutlined />}
                    aria-label="Mark as actual"
                    onClick={() => dispatch(markExtraPaymentActual(extra.id))}
                  />
                </Tooltip>
              )}
              <Tooltip title="Edit">
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  aria-label="Edit"
                  onClick={() => onEdit(extra)}
                />
              </Tooltip>
              <Popconfirm
                title="Delete this extra payment?"
                okText="Delete"
                okButtonProps={{ danger: true }}
                onConfirm={() => dispatch(removeExtraPayment(extra.id))}
              >
                <Button
                  type="text"
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  aria-label="Delete"
                />
              </Popconfirm>
            </Space>
          ),
        },
      ]}
    />
  );
};

export default ExtraPaymentTable;
