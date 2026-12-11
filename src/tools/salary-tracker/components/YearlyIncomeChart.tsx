import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { SERIES_COLORS } from '../colors';
import { IYearIncome } from '../interfaces';
import { Highcharts, moneyPointFormatter } from '@components';
import { formatMoney } from '@utils';

interface YearlyIncomeChartProps {
  years: IYearIncome[];
  currency: string;
  height?: number;
}

/** Salary and bonus earned in each calendar year, stacked */
const YearlyIncomeChart: React.FC<YearlyIncomeChartProps> = ({
  years,
  currency,
  height = 320,
}) => {
  const options = useMemo<Highcharts.Options>(
    () => ({
      chart: { type: 'column', height },
      accessibility: {
        description: 'Salary and bonus earned in each calendar year.',
      },
      xAxis: { categories: years.map((y) => String(y.year)), crosshair: true },
      yAxis: { min: 0, reversedStacks: false },
      tooltip: {
        pointFormatter: moneyPointFormatter(currency),
      },
      plotOptions: {
        column: {
          stacking: 'normal',
          borderRadius: 4,
          borderWidth: 2,
          borderColor: '#ffffff',
          maxPointWidth: 48,
        },
      },
      series: [
        {
          type: 'column',
          name: 'Salary',
          color: SERIES_COLORS.salary,
          data: years.map((y) => y.salary),
        },
        {
          type: 'column',
          name: 'Bonus',
          color: SERIES_COLORS.bonus,
          data: years.map((y) => y.bonus),
          dataLabels: {
            enabled: years.length <= 12,
            // Label the stack total on top of the bonus
            formatter() {
              return formatMoney(years[this.index].total, currency).replace(
                /\.\d+$/,
                '',
              );
            },
            crop: false,
            overflow: 'allow',
            verticalAlign: 'bottom',
            inside: false,
            style: { fontWeight: '500', textOutline: 'none' },
          },
        },
      ],
    }),
    [years, currency, height],
  );

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default YearlyIncomeChart;
