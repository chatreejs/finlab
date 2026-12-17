import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import {
  Highcharts,
  moneyPointFormatter,
  todayPlotLine,
  toTime,
} from '@components';
import { IOfferSummary } from '../useRefinance';

interface NetSavingsChartProps {
  offers: IOfferSummary[];
  currency: string;
  today: string;
  height?: number;
}

/**
 * Each offer's net savings after every installment from its switch: interest
 * saved so far minus the costs. It crosses zero at the break-even month.
 */
const NetSavingsChart: React.FC<NetSavingsChartProps> = ({
  offers,
  currency,
  today,
  height = 340,
}) => {
  const options = useMemo<Highcharts.Options>(
    () => ({
      chart: { type: 'line', height, zooming: { type: 'x' } },
      accessibility: {
        description:
          'Net savings of each offer over time: interest saved so far minus the switching costs.',
      },
      xAxis: {
        type: 'datetime',
        crosshair: true,
        plotLines: [todayPlotLine(today)],
      },
      yAxis: {
        plotLines: [{ value: 0, color: '#8c8c8c', width: 1, zIndex: 3 }],
      },
      tooltip: {
        xDateFormat: '%b %Y',
        pointFormatter: moneyPointFormatter(currency),
      },
      series: offers.map((offer) => ({
        type: 'line',
        id: offer.offer.id,
        name: offer.offer.name,
        color: offer.color,
        data: offer.netSavingsSeries.map((point): [number, number] => [
          toTime(point.date),
          point.value,
        ]),
      })),
    }),
    [offers, currency, today, height],
  );

  return <HighchartsReact highcharts={Highcharts} options={options} />;
};

export default NetSavingsChart;
