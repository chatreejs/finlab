import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { SERIES_COLORS } from '../colors';
import { IMonthIncome } from '../interfaces';
import { monthTime, todayDate } from './chart-utils';
import { Highcharts, moneyPointFormatter, todayPlotLine } from '@components';

interface SalaryChartProps {
  months: IMonthIncome[];
  currency: string;
  height?: number;
}

/** The monthly base salary over time, as steps */
const SalaryChart: React.FC<SalaryChartProps> = ({
  months,
  currency,
  height = 320,
}) => {
  const options = useMemo<Highcharts.Options>(
    () => ({
      chart: { height, zooming: { type: 'x' } },
      accessibility: { description: 'Monthly base salary in each month.' },
      legend: { enabled: false },
      xAxis: {
        type: 'datetime',
        crosshair: true,
        plotLines: [todayPlotLine(todayDate())],
      },
      yAxis: { min: 0 },
      tooltip: {
        xDateFormat: '%b %Y',
        pointFormatter: moneyPointFormatter(currency),
      },
      series: [
        {
          type: 'area',
          step: 'left',
          name: 'Monthly salary',
          color: SERIES_COLORS.salary,
          data: months.map((m) => [monthTime(m.month), m.salary]),
        },
      ],
    }),
    [months, currency, height],
  );

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default SalaryChart;
