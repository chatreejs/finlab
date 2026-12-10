import {
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { AppDispatch } from '@config';
import {
  ExtraPaymentFrequency,
  ExtraPaymentKind,
  IExtraPayment,
} from '../interfaces';
import { upsertExtraPayment } from '../slice';

const { Text } = Typography;

interface ExtraPaymentModalProps {
  open: boolean;
  /** The payment to edit; a new one when missing */
  extraPayment?: IExtraPayment;
  /** Defaults for a new payment */
  defaults?: Partial<IExtraPayment>;
  currency: string;
  onClose: () => void;
}

interface IExtraPaymentForm {
  kind: ExtraPaymentKind;
  frequency: ExtraPaymentFrequency;
  from: Dayjs;
  to?: Dayjs | null;
  amount: number;
  note?: string;
}

const toMonth = (month: string) => dayjs(`${month}-01`);

const ExtraPaymentModal: React.FC<ExtraPaymentModalProps> = ({
  open,
  extraPayment,
  defaults,
  currency,
  onClose,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const [form] = Form.useForm<IExtraPaymentForm>();
  const frequency = Form.useWatch('frequency', form);

  useEffect(() => {
    if (!open) return;
    const source = extraPayment ?? defaults;
    form.setFieldsValue({
      kind: source?.kind ?? 'simulated',
      frequency: source?.frequency ?? 'once',
      from: source?.from ? toMonth(source.from) : dayjs().add(1, 'month'),
      to: source?.to ? toMonth(source.to) : null,
      amount: source?.amount,
      note: source?.note,
    });
  }, [open, extraPayment, defaults, form]);

  const onFinish = (values: IExtraPaymentForm) => {
    dispatch(
      upsertExtraPayment({
        id: extraPayment?.id,
        kind: values.kind,
        frequency: values.frequency,
        from: values.from.format('YYYY-MM'),
        to:
          values.frequency === 'monthly' && values.to
            ? values.to.format('YYYY-MM')
            : undefined,
        amount: values.amount,
        note: values.note?.trim() ? values.note.trim() : undefined,
        enabled: extraPayment?.enabled ?? true,
      }),
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      title={extraPayment ? 'Edit extra payment' : 'Add extra payment'}
      okText="Save"
      onOk={() => form.submit()}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
      >
        <Form.Item name="kind" label="Type">
          <Radio.Group
            optionType="button"
            options={[
              { label: 'Simulation (what-if)', value: 'simulated' },
              { label: 'Actual (paid or planned)', value: 'actual' },
            ]}
          />
        </Form.Item>
        <Form.Item name="frequency" label="How often">
          <Radio.Group
            optionType="button"
            options={[
              { label: 'One-off', value: 'once' },
              { label: 'Every month', value: 'monthly' },
            ]}
          />
        </Form.Item>
        <Form.Item
          name="from"
          label={frequency === 'monthly' ? 'From' : 'Month'}
          rules={[{ required: true, message: 'Pick a month' }]}
          extra="Paid together with that month's installment."
        >
          <DatePicker picker="month" format="MMM YYYY" allowClear={false} />
        </Form.Item>
        {frequency === 'monthly' && (
          <Form.Item
            name="to"
            label="Until (optional)"
            dependencies={['from']}
            extra="Leave empty to keep paying until the loan is paid off."
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value: Dayjs | null | undefined) {
                  const from = getFieldValue('from') as Dayjs | undefined;
                  if (!value || !from || !value.isBefore(from, 'month')) {
                    return Promise.resolve();
                  }
                  return Promise.reject(
                    new Error('Must be on or after the first month'),
                  );
                },
              }),
            ]}
          >
            <DatePicker picker="month" format="MMM YYYY" />
          </Form.Item>
        )}
        <Form.Item
          name="amount"
          label="Amount"
          rules={[
            { required: true, message: 'Enter an amount' },
            { type: 'number', min: 1, message: 'Must be more than 0' },
          ]}
        >
          <InputNumber<number>
            style={{ width: '100%' }}
            min={0}
            step={1000}
            precision={2}
            suffix={currency}
            formatter={(value) =>
              `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
            }
            parser={(value) => Number((value ?? '').replace(/,/g, ''))}
          />
        </Form.Item>
        <Form.Item name="note" label="Note">
          <Input placeholder="e.g. Year-end bonus" maxLength={60} />
        </Form.Item>
        <Text type="secondary">
          Extra payments go straight to principal. The installment stays the
          same, so the loan ends sooner.
        </Text>
      </Form>
    </Modal>
  );
};

export default ExtraPaymentModal;
