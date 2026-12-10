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

interface CumulativeInterestChartProps {
  baseline: ISchedule;
  simulated: ISchedule;
  currency: string;
  today: string;
  height?: number;
}

const cumulative = (schedule: ISchedule): [number, number][] => {
  let total = 0;
  return schedule.rows.map((row) => {
    total += row.interest;
    return [toTime(row.date), total];
  });
};

/** Total interest paid so far, with and without the simulation */
const CumulativeInterestChart: React.FC<CumulativeInterestChartProps> = ({
  baseline,
  simulated,
  currency,
  today,
  height = 320,
}) => {
  const options = useMemo<Highcharts.Options>(
    () => ({
      chart: { type: 'line', height, zooming: { type: 'x' } },
      accessibility: {
        description:
          'Total interest paid over time for the current plan and the simulation.',
      },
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
      series: [
        {
          type: 'line',
          name: 'Current plan',
          color: SERIES_COLORS.currentPlan,
          data: cumulative(baseline),
        },
        {
          type: 'line',
          name: 'With simulation',
          color: SERIES_COLORS.simulation,
          data: cumulative(simulated),
        },
      ],
    }),
    [baseline, simulated, currency, today, height],
  );

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default CumulativeInterestChart;
