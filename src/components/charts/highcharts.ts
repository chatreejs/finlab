import Highcharts from 'highcharts';
import 'highcharts/highcharts-more';
import 'highcharts/modules/accessibility';
import 'highcharts/modules/exporting';
import 'highcharts/modules/export-data';

import { GRID_COLOR, TEXT_SECONDARY } from '@config';
import { formatMoney } from '@utils';

Highcharts.setOptions({
  lang: { thousandsSep: ',' },
  chart: {
    style: { fontFamily: 'Outfit, sans-serif' },
    backgroundColor: 'transparent',
    spacingTop: 16,
  },
  title: { text: undefined },
  credits: { enabled: false },
  // Screen readers read amounts to the cent, not at full float precision
  accessibility: { point: { valueDecimals: 2 } },
  legend: {
    align: 'left',
    verticalAlign: 'top',
    itemStyle: { fontWeight: '500', color: '#191919' },
  },
  xAxis: {
    lineColor: GRID_COLOR,
    tickColor: GRID_COLOR,
    labels: { style: { color: TEXT_SECONDARY } },
  },
  yAxis: {
    gridLineColor: GRID_COLOR,
    title: { text: undefined },
    labels: { style: { color: TEXT_SECONDARY } },
  },
  tooltip: {
    shared: true,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#ffffff',
    shadow: false,
    style: { color: '#191919' },
  },
  plotOptions: {
    series: {
      animation: { duration: 400 },
      marker: { enabled: false, radius: 4 },
    },
    line: { lineWidth: 2 },
    area: { lineWidth: 2, fillOpacity: 0.12 },
  },
  exporting: {
    buttons: {
      contextButton: {
        menuItems: [
          'viewFullscreen',
          'downloadPNG',
          'downloadSVG',
          'downloadCSV',
          'viewData',
        ],
      },
    },
  },
});

export { Highcharts };

/** Date-only ISO strings parse as UTC midnight, which Highcharts expects */
export const toTime = (date: string): number => Date.parse(date);

/** Returns a point's color. Our series use plain colors, never gradients or patterns. */
export const pointColor = (point: Highcharts.Point): string =>
  typeof point.color === 'string' ? point.color : '#8c8c8c';

/** A point formatter that shows the series name and an amount of money */
export const moneyPointFormatter = (currency: string) =>
  function (this: Highcharts.Point): string {
    return `<span style="color:${pointColor(this)}">●</span> ${
      this.series.name
    }: <b>${formatMoney(this.y ?? 0, currency)}</b><br/>`;
  };

/** A vertical line at today, when it falls inside the chart */
export const todayPlotLine = (
  today: string,
): Highcharts.XAxisPlotLinesOptions => ({
  value: toTime(today),
  color: '#8c8c8c',
  dashStyle: 'ShortDash',
  width: 1,
  zIndex: 3,
  label: {
    text: 'Today',
    rotation: 0,
    y: 12,
    style: { color: TEXT_SECONDARY, fontSize: '11px' },
  },
});
