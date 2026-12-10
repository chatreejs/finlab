import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { SERIES_COLORS } from '../colors';
import { ISchedule } from '../interfaces';
import { Highcharts, moneyPointFormatter } from '@components';

export type BreakdownPeriod = 'year' | 'month';

interface PaymentBreakdownChartProps {
  schedule: ISchedule;
  currency: string;
  period: BreakdownPeriod;
  today: string;
  height?: number;
}

interface IBucket {
  label: string;
  principal: number;
  extra: number;
  interest: number;
  /** All due dates in the bucket are past */
  past: boolean;
}

const toBuckets = (
  schedule: ISchedule,
  period: BreakdownPeriod,
  today: string,
): IBucket[] => {
  const buckets = new Map<string, IBucket>();
  for (const row of schedule.rows) {
    const key = period === 'year' ? row.date.slice(0, 4) : row.month;
    const bucket = buckets.get(key) ?? {
      label: key,
      principal: 0,
      extra: 0,
      interest: 0,
      past: true,
    };
    bucket.principal += row.principal - row.extraPayment;
    bucket.extra += row.extraPayment;
    bucket.interest += row.interest;
    bucket.past &&= row.date <= today;
    buckets.set(key, bucket);
  }
  return [...buckets.values()];
};

/** Where each payment goes: principal, extra principal and interest */
const PaymentBreakdownChart: React.FC<PaymentBreakdownChartProps> = ({
  schedule,
  currency,
  period,
  today,
  height = 360,
}) => {
  const options = useMemo<Highcharts.Options>(() => {
    const buckets = toBuckets(schedule, period, today);
    const firstFuture = buckets.findIndex((bucket) => !bucket.past);
    return {
      chart: { type: 'column', height },
      accessibility: {
        description: `Principal, extra payments and interest paid per ${period}.`,
      },
      xAxis: {
        categories: buckets.map((bucket) => bucket.label),
        crosshair: true,
        plotBands:
          firstFuture > 0
            ? [
                {
                  from: -0.5,
                  to: firstFuture - 0.5,
                  color: 'rgba(0, 0, 0, 0.03)',
                  label: {
                    text: 'Paid',
                    style: { color: '#666666', fontSize: '11px' },
                  },
                },
              ]
            : [],
      },
      yAxis: {
        stackLabels: { enabled: false },
      },
      tooltip: {
        pointFormatter: moneyPointFormatter(currency),
        footerFormat: '',
      },
      plotOptions: {
        column: {
          stacking: 'normal',
          borderWidth: period === 'year' ? 2 : 0,
          borderColor: '#ffffff',
          borderRadius: period === 'year' ? 4 : 0,
          pointPadding: 0.05,
          groupPadding: period === 'year' ? 0.1 : 0,
        },
      },
      series: [
        {
          type: 'column',
          name: 'Interest',
          color: SERIES_COLORS.interest,
          data: buckets.map((bucket) => bucket.interest),
        },
        {
          type: 'column',
          name: 'Extra payment',
          color: SERIES_COLORS.extra,
          data: buckets.map((bucket) => bucket.extra),
        },
        {
          type: 'column',
          name: 'Principal',
          color: SERIES_COLORS.principal,
          data: buckets.map((bucket) => bucket.principal),
        },
      ],
    };
  }, [schedule, currency, period, today, height]);

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default PaymentBreakdownChart;
