import { ILoanState } from './interfaces';

/**
 * The starting data. It is the loan from installment 30 (December 2023) with
 * its rate changes, installments and extra payments, plus two simulated extra
 * payments for the simulator to show. Replace it on the Settings page.
 */
export const SAMPLE_LOAN: ILoanState = {
  details: {
    name: 'My loan',
    currency: 'THB',
    firstInstallmentNo: 30,
    firstInstallmentDate: '2023-12-05',
    openingBalance: 3196819.06,
    totalInstallments: 360,
  },
  mrr: [
    { id: 'mrr-1', from: '2023-12', value: 7.4 },
    { id: 'mrr-2', from: '2024-11', value: 7.275 },
    { id: 'mrr-3', from: '2025-04', value: 7.175 },
    { id: 'mrr-4', from: '2025-06', value: 7.12 },
    { id: 'mrr-5', from: '2025-09', value: 6.87 },
    { id: 'mrr-6', from: '2026-01', value: 6.77 },
  ],
  mrrDiscount: [
    { id: 'disc-1', from: '2023-12', value: 2.85 },
    { id: 'disc-2', from: '2024-07', value: 1.75 },
    { id: 'disc-3', from: '2024-08', value: 3.45 },
  ],
  installment: [
    { id: 'inst-1', from: '2023-12', value: 16400 },
    { id: 'inst-2', from: '2024-07', value: 18200 },
  ],
  extraPayments: [
    {
      id: 'extra-1',
      kind: 'actual',
      frequency: 'once',
      from: '2024-08',
      amount: 301000,
      note: 'Lump sum',
      enabled: true,
    },
    {
      id: 'extra-2',
      kind: 'actual',
      frequency: 'monthly',
      from: '2024-09',
      to: '2025-04',
      amount: 11000,
      enabled: true,
    },
    {
      id: 'extra-3',
      kind: 'actual',
      frequency: 'once',
      from: '2025-03',
      amount: 100000,
      enabled: true,
    },
    {
      id: 'sim-1',
      kind: 'simulated',
      frequency: 'monthly',
      from: '2027-01',
      amount: 10000,
      note: 'Extra every month',
      enabled: true,
    },
    {
      id: 'sim-2',
      kind: 'simulated',
      frequency: 'once',
      from: '2027-04',
      amount: 200000,
      note: 'Bonus',
      enabled: true,
    },
  ],
};
