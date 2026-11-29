# Hearth & Ledger — Household Budget Planner

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/KanekiCraynet/best-household-budget-site-20261126-1457/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/KanekiCraynet/best-household-budget-site-20261126-1457/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

Entry for the [best-household-budget-site bounty on make.fun](https://make.fun/bounty/best-household-budget-site-20261126-1457): a household budget site with a dashboard, transactions, budgets, and a planner.

## What it is

A plain static site (no build step, nothing loaded over the network):

- `app/index.html` plus its ES modules, CSS, and data
- Dashboard (`#/`), Transactions (`#/transactions`), Budgets (`#/budgets`), Planner (`#/planner`)
- Screenshots of each view in `screenshots/`

## Run it

Hand the site in, the way the grader does:

```sh
node main.ts
```

Outside the grader's container, `MAKEFUN_OUTPUT_DIR` stands in for `/output`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Serve it locally in a browser:

```sh
node main.ts --serve
```

This stages the same output first, then serves `app/` on http://localhost:8080 (another port with `--port <n>`).
