/** A calendar month as `YYYY-MM`. Months compare correctly as strings. */
export type YearMonth = string;

/** A monthly base salary that applies from `from` until the next change */
export interface ISalaryEntry {
  id: string;
  from: YearMonth;
  amount: number;
  /** Such as "Promotion to senior" or "New job" */
  note?: string;
}

export interface IBonus {
  id: string;
  month: YearMonth;
  amount: number;
  note?: string;
}

/** A one-time raise on top of the yearly one, such as a promotion */
export interface IPromotion {
  id: string;
  month: YearMonth;
  /** Percent added to the salary in that month */
  raise: number;
}

export interface IScenario {
  id: string;
  name: string;
  /** Percent added to the salary every year in the raise month */
  annualRaise: number;
  /** The yearly bonus, in months of that month's salary */
  bonusMonths: number;
  promotions: IPromotion[];
}

export interface ISimulationSettings {
  /** Calendar years to project after the current one */
  years: number;
  /** The month the yearly raise takes effect, from 1 to 12 */
  raiseMonth: number;
  /** The month the yearly bonus is paid, from 1 to 12 */
  bonusMonth: number;
  /** Yearly inflation in percent, for amounts in today's money */
  inflation: number;
  /** A high yearly inflation in percent, the top of the inflation risk band */
  highInflation: number;
}

export interface ISalaryTrackerState {
  currency: string;
  /** Sorted by `from` */
  salaries: ISalaryEntry[];
  /** Sorted by `month` */
  bonuses: IBonus[];
  simulation: ISimulationSettings;
  scenarios: IScenario[];
}

/** What one month paid */
export interface IMonthIncome {
  month: YearMonth;
  salary: number;
  bonus: number;
}

/** What one calendar year paid */
export interface IYearIncome {
  year: number;
  salary: number;
  bonus: number;
  total: number;
}

/** A salary change, compared with the salary before it */
export interface IRaise {
  id: string;
  from: YearMonth;
  amount: number;
  previous: number;
  /** Percent change from `previous` */
  change: number;
  /** Months since the previous change */
  monthsSince: number;
  note?: string;
}

export interface IProjectedMonth extends IMonthIncome {
  /** True for months already past, which come from the recorded history */
  actual: boolean;
  /** Divides an amount this month to give it in today's money */
  deflator: number;
}

export interface IProjectedYear extends IYearIncome {
  /** The year's total in today's money */
  real: number;
  /** The salary in the last month of the year */
  endSalary: number;
}

export interface IProjection {
  months: IProjectedMonth[];
  years: IProjectedYear[];
  /** Everything earned from next month to the end of the projection */
  futureTotal: number;
  /** `futureTotal` in today's money */
  futureReal: number;
  finalSalary: number;
}
