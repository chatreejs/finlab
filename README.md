# FinLab

Personal finance tools in one app, built with React 19, TypeScript, Vite, Ant Design 5, Redux Toolkit with `redux-persist`, and Highcharts. The app keeps all data in the browser's localStorage and sends nothing anywhere.

## Tools

### Loan tracker (`/loan-tracker`)

- **Plans.** Keep as many plans as you like. Each plan is a loan or a way of paying one off, with its own details, rates, installments and extra payments. Pick a plan in the header, or create one with **+**. Enter the principal, MRR, discount and term, and the app suggests the installment that repays the loan within the contract. The **All plans** page lists every plan with its balance, rate and payoff date, compares their balances in one chart, and duplicates or deletes plans.
- **Overview.** Shows the outstanding principal, the current rate, the interest paid and the projected payoff. Charts show the balance, where the payments go each year or month, and the rate history.
- **Schedule.** The full amortization table. It highlights this month's installment, shows the plan with or without the simulation, and exports to CSV.
- **Simulator.** Add one-off or monthly extra payments, either as a simulation that you switch on or off, or as actual payments. The page compares the interest and time saved. A payoff goal works out the monthly extra you need to be debt-free by a chosen month.
- **Settings.** Holds the loan details and a first 3 years promotion, where each year has a fixed rate or MRR minus a discount. It shows each year's average rate and the 3-year average rate. MRR, the MRR discount and the installment are timelines, and you add an entry from the month a change takes effect. Export a plan as a JSON backup, or import one as a new plan.

Each month, the interest is the opening balance × (MRR − discount) ÷ 12. The installment pays that interest first, and the rest goes to principal. An extra payment goes to principal in full while the installment stays the same, so the loan ends sooner.

### Salary tracker (`/salary-tracker`)

- **History.** Record your monthly base salary from the month each change took effect, and each bonus in the month it was paid. Each salary row shows its change in percent, and each bonus shows how many months of salary it was worth.
- **Overview.** Shows today's salary, its yearly growth since the first record, what you have earned this year and the last bonus. Charts show the monthly salary over time and the salary and bonus earned each year. A table lists every raise with its size and the time since the one before.
- **Simulator.** Projects your salary and bonus from today to a chosen number of years ahead. Each scenario has a yearly raise, a yearly bonus in months of salary, and promotions that add a raise on top in a given month. Compare up to 8 scenarios by monthly salary, total earned and earnings per year, in future money or in today's money after inflation. The salary chart draws the salary that keeps up with your expected inflation as a dashed line, and a gray risk band up to a high inflation rate. Each scenario shows the highest inflation it keeps up with, and turns red when that is below the inflation you expect.

## Adding a tool

1. Create `src/tools/<tool>/` with its routes component and, if it keeps state, a slice.
2. List it in `TOOLS` (`src/tools/registry.tsx`). The side menu and the home page read that list.
3. Mount its routes at `<path>/*` in `src/AppRoutes.tsx`.
4. Add its reducer under its own key in `src/config/Store.ts`. Import the slice file directly, not the tool's index.

## Commands

```bash
bun install
bun run start        # dev server on localhost:3000
bun run build        # tsc and vite build into build/
bun run lint         # eslint and tsc
bun run test         # vitest (not `bun test`)
bun run format:write
```

Highcharts is free for personal and non-commercial use. Other uses need a [license](https://shop.highcharts.com/).
