import { Card, Typography } from 'antd';
import styled from 'styled-components';

const { Text } = Typography;

const Value = styled.div`
  font-size: 24px;
  font-weight: 600;
  line-height: 1.3;
  margin: 4px 0;
  font-variant-numeric: tabular-nums;
`;

interface StatCardProps {
  title: React.ReactNode;
  value: React.ReactNode;
  /** A short line under the value */
  description?: React.ReactNode;
  extra?: React.ReactNode;
}

/** A headline number with its label */
const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  description,
  extra,
}) => (
  <Card size="small" style={{ height: '100%' }}>
    <Text type="secondary">{title}</Text>
    <Value>{value}</Value>
    {description && (
      <Text type="secondary" style={{ fontSize: 13 }}>
        {description}
      </Text>
    )}
    {extra}
  </Card>
);

export default StatCard;
