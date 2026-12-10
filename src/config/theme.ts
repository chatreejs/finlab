export const PRIMARY_COLOR = '#2c6fbb';
export const HEADER_COLOR = '#14365f';

/**
 * Categorical chart colors in fixed order. Adjacent pairs pass the color
 * vision deficiency check. Each tool maps its series to these slots and keeps
 * a series on the same slot in every chart.
 */
export const CHART_COLORS = {
  blue: '#257de0',
  orange: '#f47230',
  aqua: '#00b894',
  violet: '#6a4ce2',
} as const;

/**
 * The full categorical order, for charts with one series per item the user
 * makes, such as one line per plan. Never reuse a color. Past eight series,
 * group the rest as "Other" or split the chart.
 */
export const CATEGORICAL_COLORS = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
] as const;

export const TEXT_SECONDARY = '#666666';
export const GRID_COLOR = '#ececec';
