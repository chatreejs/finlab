import { describe, expect, it } from 'vitest';

import { IBonus, ISalaryEntry, IScenario } from './interfaces';
import {
  annualGrowth,
  bonusInMonths,
  incomeByMonth,
  incomeByYear,
  inflationMatch,
  listRaises,
  monthsBetween,
  projectScenario,
  salaryAt,
} from './salary';

const salaries: ISalaryEntry[] = [
  { id: 'a', from: '2023-03', amount: 40_000 },
  { id: 'b', from: '2024-01', amount: 44_000, note: 'Yearly raise' },
  { id: 'c', from: '2025-07', amount: 55_000, note: 'Promotion' },
];

const bonuses: IBonus[] = [
  { id: 'x', month: '2023-12', amount: 40_000 },
  { id: 'y', month: '2024-12', amount: 66_000 },
  { id: 'z', month: '2024-12', amount: 4_000 },
];

const settings = {
  years: 2,
  raiseMonth: 1,
  bonusMonth: 12,
  inflation: 0,
  highInflation: 0,
};

const scenario: IScenario = {
  id: 's',
  name: 'Test',
  annualRaise: 10,
  bonusMonths: 2,
  promotions: [],
};

describe('salaryAt', () => {
  it('uses the latest change on or before the month', () => {
    expect(salaryAt(salaries, '2023-02')).toBe(0);
    expect(salaryAt(salaries, '2023-03')).toBe(40_000);
    expect(salaryAt(salaries, '2025-06')).toBe(44_000);
    expect(salaryAt(salaries, '2030-01')).toBe(55_000);
  });
});

describe('income', () => {
  it('adds bonuses paid in the same month', () => {
    const months = incomeByMonth(salaries, bonuses, '2024-11', '2025-01');
    expect(months).toEqual([
      { month: '2024-11', salary: 44_000, bonus: 0 },
      { month: '2024-12', salary: 44_000, bonus: 70_000 },
      { month: '2025-01', salary: 44_000, bonus: 0 },
    ]);
  });

  it('totals calendar years', () => {
    const years = incomeByYear(
      incomeByMonth(salaries, bonuses, '2023-03', '2024-12'),
    );
    expect(years).toEqual([
      { year: 2023, salary: 400_000, bonus: 40_000, total: 440_000 },
      { year: 2024, salary: 528_000, bonus: 70_000, total: 598_000 },
    ]);
  });
});

describe('raises', () => {
  it('lists each change against the one before', () => {
    const raises = listRaises(salaries);
    expect(raises).toHaveLength(2);
    expect(raises[0]).toMatchObject({
      from: '2024-01',
      previous: 40_000,
      monthsSince: 10,
    });
    expect(raises[0].change).toBeCloseTo(10);
    expect(raises[1].change).toBeCloseTo(25);
  });

  it('compounds growth yearly', () => {
    expect(annualGrowth(100, 121, 24)).toBeCloseTo(10);
    expect(annualGrowth(0, 121, 24)).toBe(0);
    expect(monthsBetween('2023-11', '2025-02')).toBe(15);
  });

  it('measures a bonus in months of salary', () => {
    expect(bonusInMonths(salaries, bonuses[1])).toBe(1.5);
  });
});

describe('inflationMatch', () => {
  it('grows today’s salary at the inflation rate', () => {
    const path = inflationMatch(50_000, '2025-12', '2027-12', 4);
    expect(path[0].salary).toBe(50_000);
    expect(path[12].salary).toBeCloseTo(52_000);
    expect(path.at(-1)!.salary).toBeCloseTo(50_000 * 1.04 ** 2);
  });
});

describe('projectScenario', () => {
  it('keeps past months and projects the rest', () => {
    const projection = projectScenario(
      salaries,
      bonuses,
      settings,
      scenario,
      '2025-09',
    );
    expect(projection.months[0]).toMatchObject({
      month: '2025-01',
      salary: 44_000,
      actual: true,
    });
    expect(projection.months[8]).toMatchObject({
      month: '2025-09',
      actual: true,
    });
    const december = projection.months[11];
    expect(december).toMatchObject({ salary: 55_000, bonus: 110_000 });
    expect(december.actual).toBe(false);
    // One raise a year, each January
    expect(projection.months[12].salary).toBeCloseTo(60_500);
    expect(projection.finalSalary).toBeCloseTo(66_550);
    expect(projection.years.map((y) => y.year)).toEqual([2025, 2026, 2027]);
    expect(projection.years[1].total).toBeCloseTo(60_500 * 14);
    // Oct to Dec 2025 plus two full years
    expect(projection.futureTotal).toBeCloseTo(
      55_000 * 5 + 60_500 * 14 + 66_550 * 14,
    );
    expect(projection.futureReal).toBeCloseTo(projection.futureTotal);
  });

  it('adds promotions on top of the yearly raise', () => {
    const projection = projectScenario(
      salaries,
      [],
      settings,
      {
        ...scenario,
        promotions: [{ id: 'p', month: '2026-01', raise: 20 }],
      },
      '2025-09',
    );
    expect(projection.months[12].salary).toBeCloseTo(55_000 * 1.1 * 1.2);
  });

  it('uses a recorded future salary instead of the raise', () => {
    const projection = projectScenario(
      [...salaries, { id: 'd', from: '2026-01', amount: 70_000 }],
      [],
      settings,
      scenario,
      '2025-09',
    );
    expect(projection.months[12].salary).toBe(70_000);
    expect(projection.months[24].salary).toBeCloseTo(77_000);
  });

  it('discounts future money by inflation', () => {
    const projection = projectScenario(
      salaries,
      [],
      { ...settings, inflation: 12 },
      { ...scenario, annualRaise: 0, bonusMonths: 0 },
      '2025-12',
    );
    const lastMonth = projection.months.at(-1)!;
    expect(lastMonth.deflator).toBeCloseTo(1.12 ** 2);
    expect(projection.futureReal).toBeLessThan(projection.futureTotal);
  });
});
