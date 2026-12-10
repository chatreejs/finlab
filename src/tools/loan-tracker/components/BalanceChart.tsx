import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { SERIES_COLORS } from '../colors';
import { ISchedule } from '../interfaces';
import {
  Highcharts,
  moneyPointFormatter,
  todayPlotLine,
  toTime,
} from '@components';

interface BalanceChartProps {
  baseline: ISchedule;
  /** Drawn as a second line when given */
  simulated?: ISchedule;
  openingBalance: number;
  firstInstallmentDate: string;
  currency: string;
  today: string;
  height?: number;
}

const toSeries = (
  schedule: ISchedule,
  openingBalance: number,
  firstInstallmentDate: string,
): [number, number][] => [
  // Start a day before the first installment, at the opening balance
  [toTime(firstInstallmentDate) - 86_400_000, openingBalance],
  ...schedule.rows.map((row): [number, number] => [
    toTime(row.date),
    row.closingBalance,
  ]),
];

/** Outstanding principal over time */
const BalanceChart: React.FC<BalanceChartProps> = ({
  baseline,
  simulated,
  openingBalance,
  firstInstallmentDate,
  currency,
  today,
  height = 360,
}) => {
  const options = useMemo<Highcharts.Options>(() => {
    const series: Highcharts.SeriesOptionsType[] = [
      {
        type: 'area',
        name: 'Current plan',
        color: SERIES_COLORS.currentPlan,
        data: toSeries(baseline, openingBalance, firstInstallmentDate),
      },
    ];
    if (simulated) {
      series.push({
        type: 'area',
        name: 'With simulation',
        color: SERIES_COLORS.simulation,
        data: toSeries(simulated, openingBalance, firstInstallmentDate),
      });
    }
    return {
      chart: { height, zooming: { type: 'x' } },
      accessibility: {
        description: 'Outstanding principal after each installment.',
      },
      legend: { enabled: series.length > 1 },
      xAxis: {
        type: 'datetime',
        crosshair: true,
        plotLines: [todayPlotLine(today)],
      },
      yAxis: { min: 0 },
      tooltip: {
        xDateFormat: '%b %Y',
        pointFormatter: moneyPointFormatter(currency),
      },
      series,
    };
  }, [
    baseline,
    simulated,
    openingBalance,
    firstInstallmentDate,
    currency,
    today,
    height,
  ]);

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default BalanceChart;
