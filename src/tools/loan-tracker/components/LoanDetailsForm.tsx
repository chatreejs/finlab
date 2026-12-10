import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
} from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { AppDispatch, RootState } from '@config';
import { CURRENCIES } from '../currencies';
import { getActivePlan, updateDetails } from '../slice';

interface IDetailsForm {
  name: string;
  currency: string;
  firstInstallmentNo: number;
  firstInstallmentDate: Dayjs;
  openingBalance: number;
  totalInstallments: number;
}

const amountFormatter = (value?: string | number) =>
  `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const LoanDetailsForm: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { message } = App.useApp();
  const details = useSelector(
    (state: RootState) => getActivePlan(state.loanTracker).details,
  );
  const [form] = Form.useForm<IDetailsForm>();

  useEffect(() => {
    form.setFieldsValue({
      ...details,
      firstInstallmentDate: dayjs(details.firstInstallmentDate),
    });
  }, [details, form]);

  const onFinish = (values: IDetailsForm) => {
    dispatch(
      updateDetails({
        ...values,
        name: values.name.trim(),
        firstInstallmentDate: values.firstInstallmentDate.format('YYYY-MM-DD'),
      }),
    );
    void message.success('Loan details saved');
  };

  return (
    <Card title="Loan details">
      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Row gutter={16}>
          <Col xs={24} md={16}>
            <Form.Item
              name="name"
              label="Name"
              rules={[{ required: true, whitespace: true }]}
            >
              <Input maxLength={60} />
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
              name="firstInstallmentNo"
              label="Start at installment no."
              tooltip="Start from installment 1 for a new loan, or from any installment with the balance before it."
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
              name="openingBalance"
              label="Principal before it"
              rules={[{ required: true }]}
            >
              <InputNumber<number>
                min={0}
                precision={2}
                step={1000}
                style={{ width: '100%' }}
                formatter={amountFormatter}
                parser={(value) => Number((value ?? '').replace(/,/g, ''))}
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item
              name="totalInstallments"
              label="Contract term (installments)"
              tooltip="360 for a 30-year loan. Only used to show when the contract ends."
              rules={[{ required: true }]}
            >
              <InputNumber min={1} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Button type="primary" htmlType="submit">
          Save
        </Button>
      </Form>
    </Card>
  );
};

export default LoanDetailsForm;
