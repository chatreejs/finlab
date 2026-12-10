import {
  Button,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
  Typography,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import { AppDispatch } from '@config';
import { formatMoney } from '@utils';
import { annuityPayment } from '../amortization';
import { CURRENCIES } from '../currencies';
import { loanTrackerPath } from '../paths';
import { addPlan } from '../slice';

const { Text } = Typography;

interface NewPlanModalProps {
  open: boolean;
  /** Currency to start with, such as the current plan's */
  defaultCurrency: string;
  onClose: () => void;
}

interface INewPlanForm {
  name: string;
  currency: string;
  firstInstallmentNo: number;
  firstInstallmentDate: Dayjs;
  openingBalance: number;
  totalInstallments: number;
  mrr: number;
  mrrDiscount: number;
  installment: number;
}

const amountFormatter = (value?: string | number) =>
  `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const amountParser = (value?: string) =>
  Number((value ?? '').replace(/,/g, ''));

/** Creates a plan from the loan's main figures, then opens its overview */
const NewPlanModal: React.FC<NewPlanModalProps> = ({
  open,
  defaultCurrency,
  onClose,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [form] = Form.useForm<INewPlanForm>();
  const values = Form.useWatch([], form) as Partial<INewPlanForm> | undefined;

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      currency: defaultCurrency,
      firstInstallmentNo: 1,
      firstInstallmentDate: dayjs().add(1, 'month').date(5),
      totalInstallments: 360,
    });
  }, [open, defaultCurrency, form]);

  // The installment that repays the loan within the rest of the contract
  const remaining =
    (values?.totalInstallments ?? 0) - (values?.firstInstallmentNo ?? 1) + 1;
  const suggested = annuityPayment(
    values?.openingBalance ?? 0,
    (values?.mrr ?? 0) - (values?.mrrDiscount ?? 0),
    remaining,
  );

  const onFinish = (v: INewPlanForm) => {
    const month = v.firstInstallmentDate.format('YYYY-MM');
    dispatch(
      addPlan({
        details: {
          name: v.name.trim(),
          currency: v.currency,
          firstInstallmentNo: v.firstInstallmentNo,
          firstInstallmentDate: v.firstInstallmentDate.format('YYYY-MM-DD'),
          openingBalance: v.openingBalance,
          totalInstallments: v.totalInstallments,
        },
        mrr: [{ id: 'mrr-1', from: month, value: v.mrr }],
        mrrDiscount: [{ id: 'disc-1', from: month, value: v.mrrDiscount }],
        installment: [{ id: 'inst-1', from: month, value: v.installment }],
        extraPayments: [],
      }),
    );
    onClose();
    void navigate(loanTrackerPath());
  };

  return (
    <Modal
      open={open}
      title="New plan"
      okText="Create plan"
      onOk={() => form.submit()}
      onCancel={onClose}
      width={640}
      destroyOnHidden
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        A plan is one loan, or one way of paying it off. Rate changes and extra
        payments can be added once it is created.
      </Text>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        requiredMark={false}
      >
        <Row gutter={16}>
          <Col xs={24} md={16}>
            <Form.Item
              name="name"
              label="Name"
              rules={[{ required: true, whitespace: true }]}
            >
              <Input placeholder="e.g. Condo loan" maxLength={60} autoFocus />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="currency" label="Currency">
              <Select
                options={CURRENCIES.map((code) => ({
                  label: code,
                  value: code,
                }))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="openingBalance"
              label="Principal"
              tooltip="For a loan already running, the balance before the installment you start from."
              rules={[{ required: true, message: 'Enter the principal' }]}
            >
              <InputNumber<number>
                min={0}
                precision={2}
                step={10000}
                style={{ width: '100%' }}
                formatter={amountFormatter}
                parser={amountParser}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="firstInstallmentNo"
              label="Start at installment no."
              rules={[{ required: true }]}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="firstInstallmentDate"
              label="First payment date"
              tooltip="The due date of the installment you start from: your first payment for a new loan. Later installments fall on the same day each month."
              rules={[{ required: true }]}
            >
              <DatePicker
                format="D MMM YYYY"
                allowClear={false}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="mrr"
              label="MRR"
              rules={[{ required: true, message: 'Enter MRR' }]}
            >
              <InputNumber
                min={0}
                step={0.025}
                precision={4}
                suffix="%"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="mrrDiscount"
              label="MRR discount"
              rules={[{ required: true, message: 'Enter the discount' }]}
            >
              <InputNumber
                min={0}
                step={0.05}
                precision={4}
                suffix="%"
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="totalInstallments"
              label="Contract term (installments)"
              rules={[{ required: true }]}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item
              name="installment"
              label="Monthly installment"
              rules={[{ required: true, message: 'Enter the installment' }]}
              extra={
                suggested > 0 && remaining > 0 ? (
                  <span>
                    {formatMoney(
                      suggested,
                      values?.currency ?? defaultCurrency,
                    )}{' '}
                    pays it off within the contract.{' '}
                    <Button
                      type="link"
                      size="small"
                      style={{ padding: 0 }}
                      onClick={() =>
                        form.setFieldValue('installment', suggested)
                      }
                    >
                      Use it
                    </Button>
                  </span>
                ) : undefined
              }
            >
              <InputNumber<number>
                min={0}
                precision={2}
                step={100}
                style={{ width: '100%' }}
                formatter={amountFormatter}
                parser={amountParser}
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

export default NewPlanModal;
