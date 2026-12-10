import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { Highcharts, pointColor, todayPlotLine, toTime } from '@components';
import { formatMoney } from '@utils';
import { IPlanSummary } from '../usePlanSummaries';

interface PlansBalanceChartProps {
  summaries: IPlanSummary[];
  today: string;
}

/** Outstanding principal of each plan on its current plan, one line each */
const PlansBalanceChart: React.FC<PlansBalanceChartProps> = ({
  summaries,
  today,
}) => {
  const options = useMemo<Highcharts.Options>(
    () => ({
      chart: { type: 'line', height: 360, zooming: { type: 'x' } },
      accessibility: {
        description: 'Outstanding principal of each plan over time.',
      },
      xAxis: {
        type: 'datetime',
        crosshair: true,
        plotLines: [todayPlotLine(today)],
      },
      yAxis: { min: 0 },
      tooltip: {
        xDateFormat: '%b %Y',
        pointFormatter: function (this: Highcharts.Point) {
          const summary = summaries[this.series.index];
          return `<span style="color:${pointColor(this)}">●</span> ${
            this.series.name
          }: <b>${formatMoney(this.y ?? 0, summary.plan.details.currency)}</b><br/>`;
        },
      },
      series: summaries.map((summary): Highcharts.SeriesLineOptions => ({
        type: 'line',
        name: summary.plan.details.name,
        color: summary.color,
        data: [
          [
            toTime(summary.plan.details.firstInstallmentDate) - 86_400_000,
            summary.plan.details.openingBalance,
          ],
          ...summary.schedule.rows.map((row): [number, number] => [
            toTime(row.date),
            row.closingBalance,
          ]),
        ],
      })),
    }),
    [summaries, today],
  );

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default PlansBalanceChart;
