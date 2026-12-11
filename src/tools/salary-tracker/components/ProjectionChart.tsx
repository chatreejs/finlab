import HighchartsReact from 'highcharts-react-official';
import { useMemo } from 'react';

import { INFLATION_COLOR, scenarioColor } from '../colors';
import { IProjection, IScenario, YearMonth } from '../interfaces';
import { inflationMatch } from '../salary';
import { monthTime, todayDate } from './chart-utils';
import {
  Highcharts,
  moneyPointFormatter,
  pointColor,
  todayPlotLine,
} from '@components';
import { formatMoney } from '@utils';

export type ProjectionMeasure = 'salary' | 'cumulative';

interface ProjectionChartProps {
  scenarios: IScenario[];
  projections: IProjection[];
  measure: ProjectionMeasure;
  /** Show amounts in today's money */
  real: boolean;
  currency: string;
  /** Today's salary, where the inflation lines start */
  currentSalary: number;
  today: YearMonth;
  /** Expected and high yearly inflation, in percent */
  inflation: number;
  highInflation: number;
  height?: number;
}

/**
 * Draws one line per scenario, for either the monthly salary or the total
 * earned from next month on. The salary view also draws the salary that keeps
 * up with expected inflation, and a band up to the salary that keeps up with
 * high inflation.
 */
const ProjectionChart: React.FC<ProjectionChartProps> = ({
  scenarios,
  projections,
  measure,
  real,
  currency,
  currentSalary,
  today,
  inflation,
  highInflation,
  height = 340,
}) => {
  const options = useMemo<Highcharts.Options>(() => {
    const series: Highcharts.SeriesOptionsType[] = scenarios.map(
      (scenario, index) => {
        const months = projections[index].months;
        let running = 0;
        const data = months.flatMap((m): [number, number][] => {
          const divisor = real ? m.deflator : 1;
          if (measure === 'salary')
            return [[monthTime(m.month), m.salary / divisor]];
          if (m.actual) return [];
          running += (m.salary + m.bonus) / divisor;
          return [[monthTime(m.month), running]];
        });
        return {
          type: 'line' as const,
          step: measure === 'salary' ? ('left' as const) : undefined,
          id: scenario.id,
          name: scenario.name,
          color: scenarioColor(index),
          data,
          legendIndex: index,
          zIndex: 2,
        };
      },
    );
    const end = projections[0]?.months.at(-1)?.month;
    if (measure === 'salary' && currentSalary > 0 && end) {
      const expected = inflationMatch(currentSalary, today, end, inflation);
      const high = inflationMatch(currentSalary, today, end, highInflation);
      // In today's money, divide by the expected rise in prices
      const divisor = (index: number) =>
        real ? (1 + inflation / 100) ** (index / 12) : 1;
      const [lowRate, highRate] = [inflation, highInflation].sort(
        (a, b) => a - b,
      );
      series.push(
        {
          type: 'arearange',
          id: 'inflation-risk',
          name: `Inflation risk (${lowRate}% to ${highRate}%)`,
          color: INFLATION_COLOR,
          fillOpacity: 0.14,
          lineWidth: 0,
          legendIndex: scenarios.length + 1,
          zIndex: 0,
          data: expected.map((m, index) => {
            const a = m.salary / divisor(index);
            const b = high[index].salary / divisor(index);
            return [monthTime(m.month), Math.min(a, b), Math.max(a, b)];
          }),
          tooltip: {
            pointFormatter() {
              const point = this as Highcharts.Point & {
                low: number;
                high: number;
              };
              return `<span style="color:${pointColor(this)}">●</span> ${
                this.series.name
              }: <b>${formatMoney(point.low, currency)} to ${formatMoney(
                point.high,
                currency,
              )}</b><br/>`;
            },
          },
        },
        {
          type: 'line',
          id: 'inflation-match',
          name: `Keeps up with ${inflation}% inflation`,
          color: INFLATION_COLOR,
          dashStyle: 'ShortDash',
          legendIndex: scenarios.length,
          zIndex: 1,
          data: expected.map((m, index) => [
            monthTime(m.month),
            m.salary / divisor(index),
          ]),
        },
      );
    }
    return {
      chart: { height, zooming: { type: 'x' } },
      accessibility: {
        description:
          measure === 'salary'
            ? 'Projected monthly salary for each scenario.'
            : 'Total earned from next month on, for each scenario.',
      },
      legend: { enabled: series.length > 1 },
      xAxis: {
        type: 'datetime',
        crosshair: true,
        plotLines: measure === 'salary' ? [todayPlotLine(todayDate())] : [],
      },
      yAxis: { min: 0 },
      tooltip: {
        xDateFormat: '%b %Y',
        pointFormatter: moneyPointFormatter(currency),
      },
      series,
    };
  }, [
    scenarios,
    projections,
    measure,
    real,
    currency,
    currentSalary,
    today,
    inflation,
    highInflation,
    height,
  ]);

  // Match series by id, so adding a scenario never reuses another series
  return (
    <HighchartsReact
      highcharts={Highcharts}
      options={options}
      updateArgs={[true, true, true]}
    />
  );
};

export default ProjectionChart;
