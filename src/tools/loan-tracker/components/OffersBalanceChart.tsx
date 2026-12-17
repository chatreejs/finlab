import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import {
  Highcharts,
  moneyPointFormatter,
  todayPlotLine,
  toTime,
} from '@components';
import { ISchedule } from '../interfaces';
import { IOfferSummary } from '../useRefinance';

interface OffersBalanceChartProps {
  baseline: ISchedule;
  currentColor: string;
  offers: IOfferSummary[];
  currency: string;
  today: string;
  height?: number;
}

const toSeries = (schedule: ISchedule, from = 0): [number, number][] =>
  schedule.rows
    .slice(from)
    .map((row): [number, number] => [toTime(row.date), row.closingBalance]);

/** Outstanding principal of the current plan and of each offer from its switch */
const OffersBalanceChart: React.FC<OffersBalanceChartProps> = ({
  baseline,
  currentColor,
  offers,
  currency,
  today,
  height = 340,
}) => {
  const options = useMemo<Highcharts.Options>(() => {
    const first = Math.min(
      ...offers.map((offer) =>
        offer.switchRow
          ? baseline.rows.findIndex((row) => row.no === offer.switchRow?.no)
          : baseline.rows.length,
      ),
    );
    // Start a month before the earliest switch, so the chart shows where the lines split
    const from = Math.max(0, first - 1);
    return {
      chart: { type: 'line', height, zooming: { type: 'x' } },
      accessibility: {
        description:
          'Outstanding principal of the current plan and of each offer.',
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
          id: 'current',
          name: 'Current plan',
          color: currentColor,
          data: toSeries(baseline, from),
        },
        ...offers.map((offer): Highcharts.SeriesOptionsType => ({
          type: 'line',
          id: offer.offer.id,
          name: offer.offer.name,
          color: offer.color,
          data: offer.schedule ? toSeries(offer.schedule, from) : [],
        })),
      ],
    };
  }, [baseline, currentColor, offers, currency, today, height]);

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default OffersBalanceChart;
