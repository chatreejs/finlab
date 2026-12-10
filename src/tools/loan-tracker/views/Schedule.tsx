import { DownloadOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Segmented,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import { useMemo, useState } from 'react';
import styled from 'styled-components';

import { downloadFile, formatAmount, formatDate, formatRate } from '@utils';
import { IScheduleRow } from '../interfaces';
import { scheduleToCsv } from '../schedule-csv';
import { useLoanSchedules } from '../useLoanSchedules';

const { Title, Text } = Typography;

type View = 'current' | 'simulation';

const PAGE_SIZE = 24;

const ScheduleTable = styled(Table<IScheduleRow>)`
  font-variant-numeric: tabular-nums;

  .row-past td {
    color: rgba(0, 0, 0, 0.45);
  }
  .row-current td {
    background: #e6f4ff !important;
    font-weight: 600;
  }
  .cell-extra {
    background: #e6fffb;
  }
`;

const Schedule: React.FC = () => {
  const { loan, today, baseline, simulated, hasSimulation, progress } =
    useLoanSchedules();
  const [view, setView] = useState<View>('current');
  const schedule = view === 'simulation' ? simulated : baseline;
  const currentNo = progress.current?.no;
  const currentIndex = schedule.rows.findIndex((row) => row.no === currentNo);
  const [page, setPage] = useState(
    Math.floor(Math.max(currentIndex, 0) / PAGE_SIZE) + 1,
  );

  const columns = useMemo(
    () => [
      { title: 'No.', dataIndex: 'no', width: 64, fixed: 'left' as const },
      {
        title: 'Due date',
        dataIndex: 'date',
        width: 120,
        render: (date: string) => formatDate(date),
      },
      {
        title: 'Opening balance',
        dataIndex: 'openingBalance',
        align: 'right' as const,
        render: formatAmount,
      },
      {
        title: 'Extra payment',
        dataIndex: 'extraPayment',
        align: 'right' as const,
        onCell: (row: IScheduleRow) => ({
          className: row.extraPayment > 0 ? 'cell-extra' : undefined,
        }),
        render: (value: number) => (value > 0 ? formatAmount(value) : ''),
      },
      {
        title: 'MRR',
        dataIndex: 'mrr',
        align: 'right' as const,
        render: (value: number) => formatRate(value),
      },
      {
        title: 'MRR disc.',
        dataIndex: 'mrrDiscount',
        align: 'right' as const,
        render: (value: number) => formatRate(value),
      },
      {
        title: 'Rate',
        dataIndex: 'rate',
        align: 'right' as const,
        render: (value: number, row: IScheduleRow) => (
          <Space size={4}>
            {row.promotionYear && (
              <Tooltip title={`Promotion year ${row.promotionYear}`}>
                <Tag color="gold" style={{ marginInlineEnd: 0 }}>
                  P{row.promotionYear}
                </Tag>
              </Tooltip>
            )}
            {formatRate(value)}
          </Space>
        ),
      },
      {
        title: 'Installment',
        dataIndex: 'payment',
        align: 'right' as const,
        render: formatAmount,
      },
      {
        title: 'Interest',
        dataIndex: 'interest',
        align: 'right' as const,
        render: formatAmount,
      },
      {
        title: 'Principal',
        dataIndex: 'principal',
        align: 'right' as const,
        render: formatAmount,
      },
      {
        title: 'Closing balance',
        dataIndex: 'closingBalance',
        align: 'right' as const,
        render: formatAmount,
      },
    ],
    [],
  );

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Title level={3} style={{ margin: 0 }}>
          Amortization schedule
        </Title>
        <Text type="secondary">
          Interest each month is the opening balance × rate ÷ 12. Amounts in{' '}
          {loan.details.currency}.
        </Text>
      </div>
      <Card
        title={
          <Segmented<View>
            value={view}
            onChange={setView}
            options={[
              { label: 'Current plan', value: 'current' },
              {
                label: 'With simulation',
                value: 'simulation',
                disabled: !hasSimulation,
              },
            ]}
          />
        }
        extra={
          <Space wrap>
            {currentIndex >= 0 && (
              <Button
                onClick={() =>
                  setPage(Math.floor(currentIndex / PAGE_SIZE) + 1)
                }
              >
                Go to today
              </Button>
            )}
            <Button
              icon={<DownloadOutlined />}
              onClick={() =>
                downloadFile(
                  scheduleToCsv(schedule.rows),
                  `amortization-${view}.csv`,
                  'text/csv',
                )
              }
            >
              CSV
            </Button>
          </Space>
        }
      >
        {!schedule.paidOff && (
          <Tag color="error" style={{ marginBottom: 12 }}>
            The installment never covers the interest: the loan is not paid off
          </Tag>
        )}
        <ScheduleTable
          size="small"
          rowKey="no"
          dataSource={schedule.rows}
          columns={columns}
          scroll={{ x: 1200 }}
          rowClassName={(row) =>
            row.no === currentNo
              ? 'row-current'
              : row.date <= today
                ? 'row-past'
                : ''
          }
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            showSizeChanger: false,
            onChange: setPage,
            showTotal: (total) => `${total} installments`,
          }}
          summary={() => (
            <Table.Summary fixed>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} colSpan={3}>
                  <Text strong>Total</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">
                  <Text strong>{formatAmount(schedule.totalExtra)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={4} colSpan={3} />
                <Table.Summary.Cell index={7} align="right">
                  <Text strong>
                    {formatAmount(schedule.totalPaid - schedule.totalExtra)}
                  </Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={8} align="right">
                  <Text strong>{formatAmount(schedule.totalInterest)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={9} align="right">
                  <Text strong>{formatAmount(schedule.totalPrincipal)}</Text>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={10} />
              </Table.Summary.Row>
            </Table.Summary>
          )}
        />
      </Card>
    </Space>
  );
};

export default Schedule;
