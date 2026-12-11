import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Space,
  Table,
  Typography,
} from 'antd';
import { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import { useState } from 'react';

import { YearMonth } from '../interfaces';
import { formatMoney, formatMonth } from '@utils';

const { Text } = Typography;

/** A dated amount, either a salary change or a bonus */
export interface IEntry {
  id: string;
  month: YearMonth;
  amount: number;
  note?: string;
}

interface EntryEditorProps<T extends IEntry> {
  title: string;
  description: string;
  entries: T[];
  currency: string;
  amountLabel: string;
  emptyText: string;
  /** Columns shown between the amount and the note */
  extraColumns?: ColumnsType<T>;
  onSave: (entry: Omit<IEntry, 'id'> & { id?: string }) => void;
  onRemove: (id: string) => void;
}

interface IEntryForm {
  month: Dayjs;
  amount: number;
  note?: string;
}

/** Adds, edits and deletes dated amounts. Newest first. */
const EntryEditor = <T extends IEntry>({
  title,
  description,
  entries,
  currency,
  amountLabel,
  emptyText,
  extraColumns = [],
  onSave,
  onRemove,
}: EntryEditorProps<T>) => {
  const [form] = Form.useForm<IEntryForm>();
  const [editingId, setEditingId] = useState<string>();

  const reset = () => {
    setEditingId(undefined);
    form.resetFields();
  };

  const onFinish = (values: IEntryForm) => {
    onSave({
      id: editingId,
      month: values.month.format('YYYY-MM'),
      amount: values.amount,
      note: values.note?.trim() ? values.note.trim() : undefined,
    });
    reset();
  };

  const edit = (entry: T) => {
    setEditingId(entry.id);
    form.setFieldsValue({
      month: dayjs(`${entry.month}-01`),
      amount: entry.amount,
      note: entry.note,
    });
  };

  return (
    <Card title={title}>
      <Text type="secondary" style={{ display: 'block', marginBottom: 12 }}>
        {description}
      </Text>
      <Form
        form={form}
        name={title.toLowerCase().replace(/\s+/g, '-')}
        layout="inline"
        onFinish={onFinish}
        initialValues={{ month: dayjs() }}
        style={{ marginBottom: 12, rowGap: 8 }}
      >
        <Form.Item
          name="month"
          rules={[{ required: true, message: 'Pick a month' }]}
        >
          <DatePicker
            picker="month"
            format="MMM YYYY"
            allowClear={false}
            aria-label="Month"
          />
        </Form.Item>
        <Form.Item
          name="amount"
          rules={[{ required: true, message: 'Enter an amount' }]}
        >
          <InputNumber
            min={0}
            step={1000}
            precision={2}
            suffix={currency}
            placeholder={amountLabel}
            aria-label={amountLabel}
            style={{ width: 180 }}
          />
        </Form.Item>
        <Form.Item name="note">
          <Input placeholder="Note (optional)" style={{ width: 180 }} />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              icon={editingId ? undefined : <PlusOutlined />}
            >
              {editingId ? 'Save' : 'Add'}
            </Button>
            {editingId && <Button onClick={reset}>Cancel</Button>}
          </Space>
        </Form.Item>
      </Form>
      <Table<T>
        size="small"
        rowKey="id"
        dataSource={[...entries].reverse()}
        pagination={entries.length > 12 ? { pageSize: 12 } : false}
        locale={{ emptyText }}
        rowClassName={(entry) =>
          entry.id === editingId ? 'ant-table-row-selected' : ''
        }
        scroll={{ x: 'max-content' }}
        columns={[
          {
            title: 'Month',
            dataIndex: 'month',
            render: (month: string) => formatMonth(month),
          },
          {
            title: amountLabel,
            dataIndex: 'amount',
            align: 'right',
            render: (amount: number) => formatMoney(amount, currency),
          },
          ...extraColumns,
          {
            title: 'Note',
            dataIndex: 'note',
            render: (note?: string) => note ?? <Text type="secondary">–</Text>,
          },
          {
            key: 'actions',
            width: 80,
            render: (_, entry) => (
              <Space size={0}>
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  aria-label="Edit"
                  onClick={() => edit(entry)}
                />
                <Popconfirm
                  title={`Delete the entry for ${formatMonth(entry.month)}?`}
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => {
                    if (entry.id === editingId) reset();
                    onRemove(entry.id);
                  }}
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

export default EntryEditor;
