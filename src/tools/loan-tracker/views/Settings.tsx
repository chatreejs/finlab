import { Col, Row, Space, Typography } from 'antd';
import { useSelector } from 'react-redux';

import TimelineEditor from '../components/TimelineEditor';
import { RootState } from '@config';
import { getActivePlan } from '../slice';
import { formatMoney, formatRate } from '@utils';
import DataCard from '../components/DataCard';
import LoanDetailsForm from '../components/LoanDetailsForm';
import PromotionCard from '../components/PromotionCard';

const { Title, Text } = Typography;

const Settings: React.FC = () => {
  const { currency } = useSelector(
    (state: RootState) => getActivePlan(state.loanTracker).details,
  );
  const promotionOn = useSelector(
    (state: RootState) => !!getActivePlan(state.loanTracker).promotion?.enabled,
  );

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          Settings
        </Title>
        <Text type="secondary">
          Rates and installments can change at any time: add an entry from the
          month the change takes effect.
        </Text>
      </div>
      <LoanDetailsForm />
      <PromotionCard />
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12} xxl={8}>
          <TimelineEditor
            timelineKey="mrr"
            title="MRR"
            description="The bank's Minimum Retail Rate, per year."
            format={(value) => formatRate(value, 3)}
            unit="%"
            step={0.025}
            precision={4}
          />
        </Col>
        <Col xs={24} lg={12} xxl={8}>
          <TimelineEditor
            timelineKey="mrrDiscount"
            title="MRR discount"
            description={
              promotionOn
                ? 'Your interest rate is MRR minus this discount. The promotion replaces it for installments 1–36.'
                : 'Your interest rate is MRR minus this discount.'
            }
            format={(value) => formatRate(value, 3)}
            unit="%"
            step={0.05}
            precision={4}
          />
        </Col>
        <Col xs={24} lg={12} xxl={8}>
          <TimelineEditor
            timelineKey="installment"
            title="Installment"
            description="The regular amount you pay each month."
            format={(value) => formatMoney(value, currency)}
            unit={currency}
            step={100}
            precision={2}
          />
        </Col>
      </Row>
      <DataCard />
    </Space>
  );
};

export default Settings;
