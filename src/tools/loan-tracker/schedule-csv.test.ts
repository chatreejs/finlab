import { describe, expect, it } from 'vitest';

import { SAMPLE_LOAN } from './sample-loan';
import { buildSchedule } from './amortization';
import { scheduleToCsv } from './schedule-csv';

describe('scheduleToCsv', () => {
  it('writes a header and one line per installment', () => {
    const rows = buildSchedule(SAMPLE_LOAN, { includeSimulated: false }).rows;
    const lines = scheduleToCsv(rows.slice(0, 2)).split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(
      '30,2023-12-05,3196819.06,0.00,7.4000,2.8500,4.5500,16400.00,12121.27,4278.73,3192540.33,',
    );
  });
});
