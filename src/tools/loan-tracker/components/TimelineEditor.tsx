import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  DatePicker,
  Form,
  InputNumber,
  Popconfirm,
  Space,
  Table,
  Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { AppDispatch, RootState } from '@config';
import { ITimelineEntry, TimelineKey } from '../interfaces';
import {
  getActivePlan,
  removeTimelineEntry,
  upsertTimelineEntry,
} from '../slice';
import { formatMonth } from '@utils';
import { valueAt } from '../amortization';

const { Text } = Typography;

interface TimelineEditorProps {
  timelineKey: TimelineKey;
  title: string;
  description: string;
  /** Formats a value for the table */
  format: (value: number) => string;
  unit: string;
  step: number;
  precision: number;
}

interface IEntryForm {
  month: Dayjs;
  value: number;
}

/**
 * Edits a value that changes over time, such as MRR. Each row applies from its
 * month until the next row. A value edited in the table saves on blur.
 */
const TimelineEditor: React.FC<TimelineEditorProps> = ({
  timelineKey,
  title,
  description,
  format,
  unit,
  step,
  precision,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const timeline = useSelector(
    (state: RootState) => getActivePlan(state.loanTracker)[timelineKey],
  );
  const [form] = Form.useForm<IEntryForm>();
  const [editingId, setEditingId] = useState<string>();
  const currentValue = valueAt(timeline, dayjs().format('YYYY-MM'));

  const save = (entry: Omit<ITimelineEntry, 'id'> & { id?: string }) =>
    dispatch(upsertTimelineEntry({ key: timelineKey, entry }));

  const onAdd = (values: IEntryForm) => {
    save({ from: values.month.format('YYYY-MM'), value: values.value });
    form.resetFields(['value']);
  };

  return (
    <Card
      title={title}
      extra={
        timeline.length > 0 && (
          <Text type="secondary">
            Now: <Text strong>{format(currentValue)}</Text>
          </Text>
        )
      }
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        {description}
      </Text>
      <Form
        form={form}
        layout="inline"
        onFinish={onAdd}
        initialValues={{ month: dayjs() }}
        style={{ marginBottom: 12, rowGap: 8 }}
      >
        <Form.Item
          name="month"
          rules={[{ required: true, message: 'Pick a month' }]}
        >
          <DatePicker picker="month" format="MMM YYYY" allowClear={false} />
        </Form.Item>
        <Form.Item
          name="value"
          rules={[{ required: true, message: 'Enter a value' }]}
        >
          <InputNumber
            min={0}
            step={step}
            precision={precision}
            suffix={unit}
            placeholder="Value"
            style={{ width: 170 }}
          />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" icon={<PlusOutlined />}>
            Add
          </Button>
        </Form.Item>
      </Form>
      <Table<ITimelineEntry>
        size="small"
        rowKey="id"
        dataSource={timeline}
        pagination={false}
        locale={{ emptyText: 'No entries yet' }}
        columns={[
          {
            title: 'From',
            dataIndex: 'from',
            render: (from: string) => formatMonth(from),
          },
          {
            title: 'Value',
            dataIndex: 'value',
            align: 'right',
            render: (value: number, entry) =>
              editingId === entry.id ? (
                <InputNumber
                  autoFocus
                  size="small"
                  min={0}
                  step={step}
                  precision={precision}
                  defaultValue={value}
                  onBlur={(event) => {
                    const next = Number(event.target.value.replace(/,/g, ''));
                    if (!Number.isNaN(next)) save({ ...entry, value: next });
                    setEditingId(undefined);
                  }}
                  onPressEnter={(event) =>
                    (event.target as HTMLInputElement).blur()
                  }
                />
              ) : (
                <Button
                  type="text"
                  size="small"
                  onClick={() => setEditingId(entry.id)}
                  title="Click to edit"
                >
                  {format(value)}
                </Button>
              ),
          },
          {
            key: 'actions',
            width: 48,
            render: (_, entry) => (
              <Space>
                <Popconfirm
                  title={`Delete the entry from ${formatMonth(entry.from)}?`}
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  onConfirm={() =>
                    dispatch(
                      removeTimelineEntry({ key: timelineKey, id: entry.id }),
                    )
                  }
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
    </Card>
  );
};

export default TimelineEditor;
