# CLAUDE.md

FinLab: a set of personal finance tools in one React 19 + TypeScript + Vite app, made from the `../bill-please` template (same tooling: Bun, ESLint, Prettier, commitlint and husky, Vitest). All text is in English. The UI is antd 5 (with `@ant-design/v5-patch-for-react-19`) and charts use Highcharts.

## Commands

Use Bun only. `bun run start`, `bun run build`, `bun run lint`, `bun run test`. Always run `bun run test` and never `bun test`, which starts Bun's own runner. Tests live next to the code as `src/**/*.test.ts` and import modules by relative path.

## Structure

- **Shell**: `src/App.tsx` holds the header (FinLab brand) and a collapsible side menu built from `TOOLS` (below the `lg` breakpoint it becomes a drawer opened from a header button). `src/AppRoutes.tsx` holds the top-level routes, and `src/views/home` is the tool directory.
- **Shared code**: `@components` (`StatCard`, plus the Highcharts global options and helpers in `components/charts/highcharts.ts`), `@config` (store, theme, `CHART_COLORS`) and `@utils` (formatting, `round2`, `downloadFile`, `CURRENCIES`).
- **Tools** live in `src/tools/<tool>/` and use relative imports inside the folder. Each one is listed in `src/tools/registry.tsx`, mounted at `<path>/*` and given its own key in the store. `Store.ts` imports a tool's slice file directly, not the tool's index: the index pulls in views that import `@config`, which would make an import cycle.
- **Store**: persisted under `finlab-store`, with one key per tool. `config/legacy-storage.ts` moves data saved by the old Home Loan Tracker (`hlt-store`, key `loan`) to `loanTracker` once.

## Loan Tracker (`src/tools/loan-tracker`, `/loan-tracker`)

- `LoanTrackerRoutes` and `LoanTrackerLayout` (tool header with the plan select and **+** New plan, then page tabs) cover Overview, Schedule, Simulator, Settings and All plans. Build links with `loanTrackerPath(page)`. The `<Outlet>` is keyed by the active plan id, so pages remount when the plan changes.
- **Plans**: the `loanTracker` slice (`slice.ts`) holds `{ plans: ILoanPlan[], activePlanId }`. An `ILoanPlan` is an `ILoanState` with an `id`. Every edit action changes the active plan (`getActivePlan`), and plan actions are `addPlan`, `duplicatePlan`, `deletePlan` (never the last plan), `setActivePlan` and `replaceActivePlan`. A fresh store starts with `SAMPLE_LOAN` as the plan `sample`. Persist version 2 runs `migrateToPlans` (`migrations.ts`), which wraps a single saved loan as `plan-1`. `usePlanSummaries` computes every plan for All plans; plan colors follow list order through `CATEGORICAL_COLORS`, and the comparison chart shows at most 8 plans.
- Each plan's data: MRR, MRR discount and installment are timelines (`from` `YYYY-MM` and `value`). The value in effect in a month is the latest entry on or before it (`valueAt`).
- Promotion (optional `promotion` on a plan; older plans have none): 3 years, each `fixed` (rate) or `mrrDiscount` (MRR − value). While `enabled`, it sets the rate of contract installments 1–36. Years count by installment number, not from the tracked start. `rateFor` gives each installment's rate, and rows on a promotion carry `promotionYear`. `threeYearRates` averages installments 1–36 month by month, which is the "3-year average rate" in Settings (`PromotionCard`).
- Extra payments: `kind` is `actual`, always counted, or `simulated`, counted only in the simulation and only while `enabled`. `frequency` is `once` or `monthly`.
- `buildSchedule` (`amortization.ts`): interest is the opening balance × rate ÷ 1200, at full precision. Its tests reproduce rows of the user's bank spreadsheet to the cent, so keep them passing. `useLoanSchedules` memoizes the schedules, the comparison and today's progress.
- Series colors: `SERIES_COLORS` in `colors.ts` maps onto `CHART_COLORS`. An entity keeps its color in every chart.

## Salary Tracker (`src/tools/salary-tracker`, `/salary-tracker`)

- `SalaryTrackerRoutes` and `SalaryTrackerLayout` cover Overview, History and Simulator. Build links with `salaryTrackerPath(page)`. There are no plans: the `salaryTracker` slice holds one `{ currency, salaries, bonuses, simulation, scenarios }` and starts with no salary and two scenarios.
- `salaries` are monthly base salaries from `from` (`YYYY-MM`), one per month, sorted. `salaryAt` gives the salary in effect in a month. `bonuses` are amounts paid in a month; several in one month add up.
- `projectScenario` (`salary.ts`) covers whole calendar years, from January of this year to December `simulation.years` later. Months up to today come from the history. Later months start from today's salary: the raise month adds `annualRaise`, a promotion adds its `raise` on top, and the bonus month pays `bonusMonths` × that month's salary. A salary recorded for a future month replaces the projected one and skips that month's raise. `deflator` turns an amount into today's money at `simulation.inflation`.
- Inflation risk: on the Salary view, `ProjectionChart` draws `inflationMatch` (today's salary grown at an inflation rate) as a dashed line at `simulation.inflation` and a gray `arearange` band up to `simulation.highInflation` (needs `highcharts-more`, loaded in `highcharts.ts`). Each scenario card shows its break-even inflation, the yearly growth from today's salary to the final one. `useSalaryTracker` fills simulation settings missing from older saves from `initialSalaryTrackerState`. Series carry ids and the chart updates one-to-one, so adding a scenario never reuses another series.
- `useSalaryTracker` memoizes the history, the raises and one projection per scenario. Scenarios are capped at `MAX_SCENARIOS` (8) and take `CATEGORICAL_COLORS` in list order. Salary and bonus keep `SERIES_COLORS` in `colors.ts`.
