# FinLab

Personal finance tools in one app. Built from the [bill-please](../bill-please) template: React 19, TypeScript, Vite, Ant Design 5, Redux Toolkit with `redux-persist`, and Highcharts. All data is kept in the browser's localStorage. Nothing is sent anywhere.

## Tools

### Loan Tracker (`/loan-tracker`)

- **Plans**: keep as many plans as you like, each a loan or a way of paying one off, with its own details, rates, installments and extra payments. Pick the plan in the header, or create one with **+**: enter the principal, MRR, discount and term, and it suggests the installment that repays within the contract. **All plans** lists every plan with its balance, rate and payoff, compares their balances in one chart, and duplicates or deletes plans.
- **Overview**: outstanding principal, the current rate, interest paid and the projected payoff, with charts of the balance, where the payments go (yearly or monthly) and the rate history.
- **Schedule**: the full amortization table. It highlights this month's installment, can show the plan with or without the simulation, and exports to CSV.
- **Simulator**: add one-off or monthly extra payments as a *simulation* (switch each on or off) or as *actual* payments. It compares interest and time saved, and a payoff goal works out the monthly extra needed to be debt-free by a chosen month.
- **Settings**: loan details; a **first 3 years promotion** (each year a fixed rate or MRR minus a discount) with each year's average rate and the **3-year average rate**; and MRR, MRR discount and installment as timelines. Add an entry from the month a change takes effect, at any time. Export the plan as a JSON backup, or import one as a new plan.

Each month, interest is the opening balance × (MRR − discount) ÷ 12. The installment pays that interest first and the rest goes to principal. An extra payment goes to principal in full, and the installment stays the same, so the loan ends sooner.

## Adding a tool

1. Create `src/tools/<tool>/` with its routes component and, if it keeps state, a slice.
2. List it in `TOOLS` (`src/tools/registry.tsx`). The side menu and the home page read that list.
3. Mount its routes at `<path>/*` in `src/AppRoutes.tsx`.
4. Add its reducer under its own key in `src/config/Store.ts`. Import the slice file directly, not the tool's index.

## Commands

```bash
bun install
bun run start        # dev server on localhost:3000
bun run build        # tsc + vite build → build/
bun run lint         # eslint + tsc
bun run test         # vitest (not `bun test`)
bun run format:write
```

Highcharts is free for personal and non-commercial use. Other uses need a [license](https://shop.highcharts.com/).
