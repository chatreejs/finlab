import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { SERIES_COLORS } from '../colors';
import { ISchedule } from '../interfaces';
import { formatRate } from '@utils';
import { Highcharts, pointColor, todayPlotLine, toTime } from '@components';

interface RateChartProps {
  schedule: ISchedule;
  today: string;
  height?: number;
}

const DAY = 86_400_000;

/** A shaded band over the installments on a promotion rate */
const promotionBand = (
  schedule: ISchedule,
): Highcharts.XAxisPlotBandsOptions[] => {
  const rows = schedule.rows.filter((row) => row.promotionYear);
  const first = rows[0];
  const last = rows.at(-1);
  if (!first || !last) return [];
  return [
    {
      // Each step lasts until the next installment, so end the band a month later
      from: toTime(first.date) - DAY,
      to: toTime(last.date) + 30 * DAY,
      color: 'rgba(242, 166, 0, 0.08)',
      label: {
        text: 'Promotion',
        // Put the label at the bottom of the band, away from the Today label,
        // and let it overflow so a narrow band does not cut it short
        verticalAlign: 'bottom',
        align: 'left',
        x: 4,
        y: -8,
        style: {
          color: '#666666',
          fontSize: '11px',
          textOverflow: 'clip',
          whiteSpace: 'nowrap',
        },
      },
    },
  ];
};

/** MRR, the discount and the resulting interest rate, as steps */
const RateChart: React.FC<RateChartProps> = ({
  schedule,
  today,
  height = 300,
}) => {
  const options = useMemo<Highcharts.Options>(() => {
    const line = (
      name: string,
      color: string,
      pick: (row: ISchedule['rows'][number]) => number,
    ): Highcharts.SeriesLineOptions => ({
      type: 'line',
      name,
      color,
      step: 'left',
      data: schedule.rows.map((row) => [toTime(row.date), pick(row)]),
    });
    return {
      chart: { height, zooming: { type: 'x' } },
      accessibility: {
        description: 'MRR, MRR discount and interest rate by month.',
      },
      xAxis: {
        type: 'datetime',
        crosshair: true,
        plotLines: [todayPlotLine(today)],
        plotBands: promotionBand(schedule),
      },
      yAxis: {
        min: 0,
        labels: { format: '{value}%' },
      },
      tooltip: {
        xDateFormat: '%b %Y',
        pointFormatter: function (this: Highcharts.Point) {
          return `<span style="color:${pointColor(this)}">●</span> ${
            this.series.name
          }: <b>${formatRate(this.y ?? 0, 3)}</b><br/>`;
        },
      },
      series: [
        line('MRR', SERIES_COLORS.mrr, (row) => row.mrr),
        line(
          'MRR discount',
          SERIES_COLORS.mrrDiscount,
          (row) => row.mrrDiscount,
        ),
        line('Interest rate', SERIES_COLORS.rate, (row) => row.rate),
      ],
    };
  }, [schedule, today, height]);

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default RateChart;
