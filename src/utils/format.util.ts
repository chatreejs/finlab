import dayjs from 'dayjs';

const numberFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 1234.5 → "1,234.50" */
export const formatAmount = (value: number): string =>
  numberFormat.format(value);

/** 1234.5 → "฿1,234.50"; or "1,234.50 XYZ" for an unknown code */
export const formatMoney = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(value);
  } catch {
    return `${formatAmount(value)} ${currency}`;
  }
};

/** 3.95 → "3.9500%", the way a bank statement shows rates */
export const formatRate = (value: number, digits = 4): string =>
  `${value.toFixed(digits)}%`;

export const formatDate = (date: string): string =>
  dayjs(date).format('D MMM YYYY');

export const formatMonth = (month: string): string =>
  dayjs(`${month}-01`).format('MMM YYYY');

/** 27 → "2 yr 3 mo" */
export const formatDuration = (months: number): string => {
  const years = Math.floor(Math.abs(months) / 12);
  const rest = Math.abs(months) % 12;
  const parts = [];
  if (years) parts.push(`${years} yr`);
  if (rest || !years) parts.push(`${rest} mo`);
  return `${months < 0 ? '-' : ''}${parts.join(' ')}`;
};
