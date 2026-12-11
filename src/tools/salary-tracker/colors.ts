import { CATEGORICAL_COLORS, CHART_COLORS } from '@config';

/** What each chart color means in Salary Tracker */
export const SERIES_COLORS = {
  salary: CHART_COLORS.blue,
  bonus: CHART_COLORS.orange,
} as const;

/** Gray, so no one mistakes the inflation lines for a scenario */
export const INFLATION_COLOR = '#8c8c8c';

/** Scenarios take the categorical colors in list order */
export const scenarioColor = (index: number): string =>
  CATEGORICAL_COLORS[index % CATEGORICAL_COLORS.length];
