import dayjs from 'dayjs';

import {
  IBonus,
  IMonthIncome,
  IProjectedMonth,
  IProjectedYear,
  IProjection,
  IRaise,
  ISalaryEntry,
  IScenario,
  ISimulationSettings,
  IYearIncome,
  YearMonth,
} from './interfaces';

export const addMonths = (month: YearMonth, count: number): YearMonth =>
  dayjs(`${month}-01`).add(count, 'month').format('YYYY-MM');

/** Whole months from `from` to `to`, negative when `to` is earlier */
export const monthsBetween = (from: YearMonth, to: YearMonth): number => {
  const [fromYear, fromMonth] = from.split('-').map(Number);
  const [toYear, toMonth] = to.split('-').map(Number);
  return (toYear - fromYear) * 12 + (toMonth - fromMonth);
};

/** 1 to 12 */
const monthOfYear = (month: YearMonth): number => Number(month.slice(5, 7));

/** The salary from the latest change on or before a month, or 0 before the first */
export const salaryAt = (
  salaries: ISalaryEntry[],
  month: YearMonth,
): number => {
  let amount = 0;
  for (const entry of salaries) {
    if (entry.from > month) break;
    amount = entry.amount;
  }
  return amount;
};

const bonusesByMonth = (bonuses: IBonus[]): Map<YearMonth, number> => {
  const totals = new Map<YearMonth, number>();
  for (const bonus of bonuses) {
    totals.set(bonus.month, (totals.get(bonus.month) ?? 0) + bonus.amount);
  }
  return totals;
};

/** What each month from `from` to `to`, both included, paid */
export const incomeByMonth = (
  salaries: ISalaryEntry[],
  bonuses: IBonus[],
  from: YearMonth,
  to: YearMonth,
): IMonthIncome[] => {
  const bonusTotals = bonusesByMonth(bonuses);
  const months: IMonthIncome[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) {
    months.push({
      month,
      salary: salaryAt(salaries, month),
      bonus: bonusTotals.get(month) ?? 0,
    });
  }
  return months;
};

/** Adds months up by calendar year */
export const incomeByYear = (months: IMonthIncome[]): IYearIncome[] => {
  const years = new Map<number, IYearIncome>();
  for (const { month, salary, bonus } of months) {
    const year = Number(month.slice(0, 4));
    const totals = years.get(year) ?? { year, salary: 0, bonus: 0, total: 0 };
    totals.salary += salary;
    totals.bonus += bonus;
    totals.total += salary + bonus;
    years.set(year, totals);
  }
  return [...years.values()];
};

/** Every salary change after the first, with its size */
export const listRaises = (salaries: ISalaryEntry[]): IRaise[] =>
  salaries.slice(1).map((entry, index) => {
    const before = salaries[index];
    return {
      id: entry.id,
      from: entry.from,
      amount: entry.amount,
      previous: before.amount,
      change: before.amount > 0 ? (entry.amount / before.amount - 1) * 100 : 0,
      monthsSince: monthsBetween(before.from, entry.from),
      note: entry.note,
    };
  });

/**
 * The yearly growth rate, in percent, that turns `start` into `end` over
 * `months` months, compounded once a year.
 */
export const annualGrowth = (
  start: number,
  end: number,
  months: number,
): number => {
  if (start <= 0 || end <= 0 || months <= 0) return 0;
  return ((end / start) ** (12 / months) - 1) * 100;
};

/** The bonus as months of the salary paid in the same month */
export const bonusInMonths = (
  salaries: ISalaryEntry[],
  bonus: IBonus,
): number => {
  const salary = salaryAt(salaries, bonus.month);
  return salary > 0 ? bonus.amount / salary : 0;
};

/**
 * The monthly salary that keeps today's buying power when prices rise
 * `inflation` percent a year, from `today` to `end`
 */
export const inflationMatch = (
  salary: number,
  today: YearMonth,
  end: YearMonth,
  inflation: number,
): IMonthIncome[] => {
  const months: IMonthIncome[] = [];
  for (
    let month = today, index = 0;
    month <= end;
    month = addMonths(month, 1), index++
  ) {
    months.push({
      month,
      salary: salary * (1 + inflation / 100) ** (index / 12),
      bonus: 0,
    });
  }
  return months;
};

/**
 * Projects a scenario over whole calendar years, from January of the current
 * year to December `settings.years` years later. Months up to `today` come
 * from the recorded history. Later months start from today's salary. Each
 * raise month adds the scenario's yearly raise, each promotion adds its own
 * raise on top, and each bonus month pays `bonusMonths` times that month's
 * salary. A salary change recorded for a future month replaces the
 * projected salary from then on, and that month gets no yearly raise.
 */
export const projectScenario = (
  salaries: ISalaryEntry[],
  bonuses: IBonus[],
  settings: ISimulationSettings,
  scenario: IScenario,
  today: YearMonth,
): IProjection => {
  const firstYear = Number(today.slice(0, 4));
  const start = `${firstYear}-01`;
  const end = `${firstYear + settings.years}-12`;
  const actual = incomeByMonth(salaries, bonuses, start, today);
  const recorded = new Map(salaries.map((entry) => [entry.from, entry.amount]));
  const monthlyInflation = 1 + settings.inflation / 100;

  const months: IProjectedMonth[] = actual.map((income) => ({
    ...income,
    actual: true,
    deflator: 1,
  }));
  let salary = salaryAt(salaries, today);
  for (
    let month = addMonths(today, 1), index = 1;
    month <= end;
    month = addMonths(month, 1), index++
  ) {
    const set = recorded.get(month);
    if (set !== undefined) salary = set;
    else if (monthOfYear(month) === settings.raiseMonth)
      salary *= 1 + scenario.annualRaise / 100;
    for (const promotion of scenario.promotions) {
      if (promotion.month === month) salary *= 1 + promotion.raise / 100;
    }
    months.push({
      month,
      salary,
      bonus:
        monthOfYear(month) === settings.bonusMonth
          ? salary * scenario.bonusMonths
          : 0,
      actual: false,
      deflator: monthlyInflation ** (index / 12),
    });
  }

  const years: IProjectedYear[] = incomeByYear(months).map((totals) => {
    const inYear = months.filter((m) => m.month.startsWith(`${totals.year}-`));
    return {
      ...totals,
      real: inYear.reduce(
        (sum, m) => sum + (m.salary + m.bonus) / m.deflator,
        0,
      ),
      endSalary: inYear.at(-1)?.salary ?? 0,
    };
  });
  const future = months.filter((m) => !m.actual);

  return {
    months,
    years,
    futureTotal: future.reduce((sum, m) => sum + m.salary + m.bonus, 0),
    futureReal: future.reduce(
      (sum, m) => sum + (m.salary + m.bonus) / m.deflator,
      0,
    ),
    finalSalary: months.at(-1)?.salary ?? 0,
  };
};
