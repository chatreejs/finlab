import { IScheduleRow } from './interfaces';

const HEADERS = [
  'No.',
  'Due date',
  'Opening balance',
  'Extra payment',
  'MRR (%)',
  'MRR discount (%)',
  'Interest rate (%)',
  'Installment',
  'Interest',
  'Principal',
  'Closing balance',
  'Promotion year',
];

/** The schedule as CSV, with amounts to the cent and rates as the app shows them */
export const scheduleToCsv = (rows: IScheduleRow[]): string =>
  [
    HEADERS.join(','),
    ...rows.map((row) =>
      [
        row.no,
        row.date,
        row.openingBalance.toFixed(2),
        row.extraPayment.toFixed(2),
        row.mrr.toFixed(4),
        row.mrrDiscount.toFixed(4),
        row.rate.toFixed(4),
        row.payment.toFixed(2),
        row.interest.toFixed(2),
        row.principal.toFixed(2),
        row.closingBalance.toFixed(2),
        row.promotionYear ?? '',
      ].join(','),
    ),
  ].join('\n');
