// HTML for each page of Hearth & Ledger, built from the household's state.
// Every user-entered value is escaped before it goes into the page.

import { CATEGORIES, MONTHS } from './data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const money = (n) =>
  (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = (n) =>
  (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');

export const catOf = (id) => CATEGORIES.find((c) => c.id === id) || { id, label: 'Other', color: '#9aa5b1' };
export const incomeOf = (st) => st.transactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
export const spentOf = (st) => st.transactions.filter((t) => t.amount < 0).reduce((s, t) => s - t.amount, 0);
export const spentByCat = (st) => {
  const m = {};
  for (const t of st.transactions) if (t.amount < 0) m[t.cat] = (m[t.cat] || 0) + -t.amount;
  return m;
};
export const totalBudget = (st) => Object.values(st.budgets).reduce((s, v) => s + v, 0);

function statCards(st) {
  const income = incomeOf(st);
  const spent = spentOf(st);
  const left = income - spent;
  const rate = income > 0 ? Math.round(((income - spent) / income) * 100) : 0;
  return `<section class="cards" aria-label="November summary">
    <article class="card"><span>Income · Nov</span><strong>${money0(income)}</strong><small>2 paydays + $120 bike sale</small></article>
    <article class="card"><span>Spent · Nov</span><strong>${money0(spent)}</strong><small>across ${st.transactions.filter((t) => t.amount < 0).length} purchases &amp; bills</small></article>
    <article class="card ${left < 0 ? 'bad' : 'good'}"><span>Left to spend</span><strong>${money0(left)}</strong><small>${left >= 0 ? 'on track for the month' : 'over income — check budgets'}</small></article>
    <article class="card"><span>Saved this month</span><strong>${rate}%</strong><small>${money0(left)} of income not spent</small></article>
  </section>`;
}

function alerts(st) {
  const byCat = spentByCat(st);
  const over = CATEGORIES.filter((c) => (byCat[c.id] || 0) > st.budgets[c.id]);
  const near = CATEGORIES.filter((c) => {
    const s = byCat[c.id] || 0;
    return s < st.budgets[c.id] && s > st.budgets[c.id] * 0.9;
  });
  if (!over.length && !near.length) return `<p class="ok-banner">✓ Every category is inside its budget so far this month.</p>`;
  return `<div class="alerts" role="alert">
    ${over.map((c) => `<p class="alert bad">⚠ ${esc(c.label)} is over budget: ${money0(byCat[c.id])} spent of ${money0(st.budgets[c.id])}.</p>`).join('')}
    ${near.map((c) => `<p class="alert warn">● ${esc(c.label)} is nearly at its limit: ${money0(byCat[c.id])} of ${money0(st.budgets[c.id])}.</p>`).join('')}
  </div>`;
}

export function dashboard(st) {
  const byCat = spentByCat(st);
  const slices = CATEGORIES.map((c) => ({ ...c, value: byCat[c.id] || 0 })).filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const months = MONTHS.map((m) => (m.month === st.month ? { ...m, spent: spentOf(st) } : m));
  const recent = [...st.transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  return `
  <h1>November budget — ${esc(st.household)}</h1>
  <p class="lede">One page for the whole household: what came in, what went out, and what is left. Figures below are the sample household's example numbers — add your own on the <a href="#/transactions">Transactions</a> page.</p>
  ${statCards(st)}
  ${alerts(st)}
  <div class="grid2">
    <section class="panel"><h2>Where the money went</h2>
      <canvas id="donut" width="300" height="220" aria-label="Donut chart of spending by category"></canvas>
      <ul class="legend">${slices.map((s) => `<li><i style="background:${s.color}"></i>${esc(s.label)} <b>${money0(s.value)}</b></li>`).join('')}</ul>
    </section>
    <section class="panel"><h2>Income vs spending — last 6 months</h2>
      <canvas id="bars" width="600" height="220" aria-label="Bar chart of income and spending, June to November"></canvas>
      <p class="legend-line"><i class="sw" style="background:#2f6f5e"></i> Income &nbsp; <i class="sw" style="background:#c96f4a"></i> Spending</p>
      <p>November is the strongest month so far: spending is ${money0(spentOf(st))} against ${money0(incomeOf(st))} coming in.</p>
      <p><a href="#/reports">See the full monthly report →</a></p>
    </section>
  </div>
  <section class="panel"><h2>Recent spending</h2>
    <table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead>
    <tbody>${recent.map((t) => `<tr><td>${esc(t.date)}</td><td>${esc(t.desc)}</td><td>${t.amount > 0 ? 'Income' : esc(catOf(t.cat).label)}</td><td class="num ${t.amount > 0 ? 'in' : 'out'}">${money(t.amount)}</td></tr>`).join('')}</tbody></table>
    <p><a href="#/transactions">All ${st.transactions.length} transactions →</a> · <a href="#/budgets">Check budgets →</a> · <a href="#/goals">Savings goals →</a></p>
  </section>`;
}

export function transactions(st, filter = {}) {
  const q = (filter.q || '').toLowerCase();
  const rows = [...st.transactions]
    .filter((t) => (!filter.cat || t.cat === filter.cat) && (!filter.type || (filter.type === 'in' ? t.amount > 0 : t.amount < 0)) && (!q || t.desc.toLowerCase().includes(q) || t.date.includes(q)))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const opts = CATEGORIES.map((c) => `<option value="${c.id}" ${filter.cat === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('');
  return `
  <h1>Transactions</h1>
  <p class="lede">Every dollar in and out, in one list. Add a purchase as it happens and the dashboard, budgets and reports update at once.</p>
  <section class="panel"><h2>Add a transaction</h2>
    <form id="tx-form" class="form-grid">
      <label>Date <input type="date" name="date" value="2026-11-28" required></label>
      <label>Description <input type="text" name="desc" placeholder="e.g. Weekly shop — GreenMart" maxlength="80" required></label>
      <label>Category <select name="cat">${opts}</select></label>
      <label>Type <select name="type"><option value="out">Spending</option><option value="in">Income</option></select></label>
      <label>Amount ($) <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button class="btn" type="submit">Add transaction</button>
    </form>
    <p class="hint" id="tx-msg" aria-live="polite"></p>
  </section>
  <section class="panel"><h2>All transactions <span class="count">${rows.length} shown</span></h2>
    <div class="filters">
      <label>Category <select id="tx-filter-cat"><option value="">All categories</option>${opts}</select></label>
      <label>Type <select id="tx-filter-type"><option value="">Income &amp; spending</option><option value="in">Income only</option><option value="out">Spending only</option></select></label>
      <label>Search <input type="search" id="tx-filter-q" placeholder="Search description or date" value="${esc(filter.q || '')}"></label>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
    <tbody>${rows.map((t) => `<tr><td>${esc(t.date)}</td><td>${esc(t.desc)}</td><td>${t.amount > 0 ? 'Income' : esc(catOf(t.cat).label)}</td><td class="num ${t.amount > 0 ? 'in' : 'out'}">${money(t.amount)}</td><td><button class="btn small danger" data-del="${esc(t.id)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5">Nothing matches — clear the filters.</td></tr>'}</tbody></table></div>
  </section>`;
}

export function budgets(st) {
  const byCat = spentByCat(st);
  const spent = spentOf(st);
  const budget = totalBudget(st);
  return `
  <h1>Budgets</h1>
  <p class="lede">A monthly limit for each category. Set a limit that fits the household, and the bar shows how much of it November has used. Limits are saved in this browser.</p>
  <section class="cards">
    <article class="card"><span>Total budgeted</span><strong>${money0(budget)}</strong><small>all categories, November</small></article>
    <article class="card"><span>Total spent</span><strong>${money0(spent)}</strong><small>${Math.round((spent / budget) * 100)}% of the total budget</small></article>
    <article class="card ${spent <= budget ? 'good' : 'bad'}"><span>Budget left</span><strong>${money0(budget - spent)}</strong><small>${spent <= budget ? 'inside the plan' : 'over the plan'}</small></article>
  </section>
  <section class="panel"><h2>Category budgets — November 2026</h2>
  ${CATEGORIES.map((c) => {
    const s = byCat[c.id] || 0;
    const lim = st.budgets[c.id];
    const pct = lim > 0 ? Math.min(100, Math.round((s / lim) * 100)) : 0;
    const over = s > lim;
    return `<div class="budget-row ${over ? 'over' : ''}">
      <div class="budget-head"><span class="dot" style="background:${c.color}"></span><strong>${esc(c.label)}</strong>
      <span>${money0(s)} of ${money0(lim)} · ${pct}%</span></div>
      <div class="bar"><i style="width:${pct}%;background:${over ? '#b3382e' : c.color}"></i></div>
      <form class="budget-form" data-cat="${c.id}">
        <label>Monthly limit ($) <input type="number" name="limit" min="0" step="10" value="${lim}" required></label>
        <button class="btn small" type="submit">Save limit</button>
        <span class="left">${over ? `⚠ ${money0(s - lim)} over` : `${money0(lim - s)} left`}</span>
      </form>
    </div>`;
  }).join('')}
  </section>
  <p class="hint">Tip: a good starting point is last month's real spending per category — see <a href="#/reports">Reports</a> — then trim one category at a time.</p>`;
}

export function goals(st) {
  return `
  <h1>Savings goals</h1>
  <p class="lede">What the household is saving for, and how close each goal is. Add money whenever there is some to spare — the dashboard's “left to spend” is the honest source.</p>
  <div class="grid2">
  ${st.goals.map((g) => {
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return `<section class="panel goal">
      <h2>${esc(g.name)}</h2><p>${esc(g.note)}</p>
      <p class="big">${money0(g.saved)} <span>of ${money0(g.target)} · ${pct}%</span></p>
      <div class="bar"><i style="width:${pct}%;background:#2f6f5e"></i></div>
      <p>${money0(g.target - g.saved)} to go.</p>
      <form class="contribute-form" data-goal="${esc(g.id)}">
        <label>Add savings ($) <input type="number" name="amount" min="1" step="1" placeholder="50" required></label>
        <button class="btn small" type="submit">Add to goal</button>
      </form>
      <p><button class="btn small danger" data-goal-del="${esc(g.id)}">Remove goal</button></p>
    </section>`;
  }).join('')}
  </div>
  <section class="panel"><h2>Start a new goal</h2>
    <form id="goal-form" class="form-grid">
      <label>Goal name <input type="text" name="name" placeholder="e.g. New washing machine" maxlength="60" required></label>
      <label>Target ($) <input type="number" name="target" min="1" step="10" placeholder="500" required></label>
      <label>Already saved ($) <input type="number" name="saved" min="0" step="10" value="0"></label>
      <label>Note <input type="text" name="note" placeholder="Why this matters" maxlength="80"></label>
      <button class="btn" type="submit">Add goal</button>
    </form>
  </section>`;
}

export function planner(st) {
  const income = incomeOf(st);
  const byCat = spentByCat(st);
  const needs = ['housing', 'groceries', 'utilities', 'transport', 'health', 'kids'].reduce((s, c) => s + (byCat[c] || 0), 0);
  const wants = ['dining', 'fun', 'clothing', 'other'].reduce((s, c) => s + (byCat[c] || 0), 0);
  const saved = byCat.savings || 0;
  const fund = st.goals[0] || { saved: 0, target: 1 };
  const toGo = Math.max(0, fund.target - fund.saved);
  const monthsNow = Math.max(1, Math.ceil(toGo / Math.max(1, saved)));
  const monthsFaster = Math.max(1, Math.ceil(toGo / (Math.max(1, saved) + 100)));
  return `
  <h1>Budget planner — the 50 · 30 · 20 rule</h1>
  <p class="lede">A classic household split: about 50% of take-home pay on needs, 30% on wants, 20% on savings and extra debt payments. Move the sliders to fit your household, then compare with what November actually cost.</p>
  <section class="panel"><h2>Your plan</h2>
    <form id="plan-form" class="form-grid">
      <label>Monthly take-home pay ($) <input type="number" id="plan-income" min="0" step="50" value="${Math.round(income)}"></label>
      <label>Needs — <output id="plan-needs-out">50%</output> <input type="range" id="plan-needs" min="30" max="70" value="50"></label>
      <label>Wants — <output id="plan-wants-out">30%</output> <input type="range" id="plan-wants" min="10" max="50" value="30"></label>
      <label>Savings — <output id="plan-save-out">20%</output> <input type="range" id="plan-save" min="5" max="50" value="20"></label>
    </form>
    <div class="cards" id="plan-out"></div>
    <p class="hint">Sliders always add to 100%: raising one lowers the others.</p>
  </section>
  <section class="panel"><h2>November reality vs the rule</h2>
    <table><thead><tr><th>Bucket</th><th>Rule (50 · 30 · 20)</th><th>Actual Nov</th><th class="num">Difference</th></tr></thead><tbody>
      <tr><td>Needs</td><td>${money0(income * 0.5)}</td><td>${money0(needs)}</td><td class="num ${needs <= income * 0.5 ? 'in' : 'out'}">${money0(income * 0.5 - needs)}</td></tr>
      <tr><td>Wants</td><td>${money0(income * 0.3)}</td><td>${money0(wants)}</td><td class="num ${wants <= income * 0.3 ? 'in' : 'out'}">${money0(income * 0.3 - wants)}</td></tr>
      <tr><td>Savings</td><td>${money0(income * 0.2)}</td><td>${money0(saved)}</td><td class="num ${saved >= income * 0.2 ? 'in' : 'out'}">${money0(saved - income * 0.2)}</td></tr>
    </tbody></table>
    <p>${(() => {
      const gaps = [
        { name: 'needs, mostly rent and groceries', gap: needs - income * 0.5 },
        { name: 'wants: dining out and fun add up fast', gap: wants - income * 0.3 },
        { name: 'savings: only ' + money0(saved) + ' of the ' + money0(income * 0.2) + ' target was set aside', gap: income * 0.2 - saved },
      ].filter((g) => g.gap > 0).sort((a, b) => b.gap - a.gap);
      return gaps.length === 0
        ? 'November fits the rule: needs and wants are inside their shares, and savings are on target.'
        : 'November is close to the rule — the biggest gap is ' + gaps[0].name + '.';
    })()}</p>
    <p><a href="#/budgets">Adjust a category budget →</a></p>
  </section>
  <section class="panel"><h2>What if I save $100 more a month?</h2>
    <p>At the current pace the ${esc(fund.name.toLowerCase())} (${money0(fund.saved)} of ${money0(fund.target)}) is full in about ${monthsNow} month${monthsNow === 1 ? '' : 's'}. Saving $100 more a month — one takeaway fewer a week — fills it in about ${monthsFaster} month${monthsFaster === 1 ? '' : 's'} instead, and frees the same money for the next goal after that.</p>
  </section>`;
}

export function reports(st) {
  const byCat = spentByCat(st);
  const income = incomeOf(st);
  const spent = spentOf(st);
  return `
  <h1>Reports</h1>
  <p class="lede">The month in numbers, category by category, and the last six months side by side. Export a copy for your records — the file never leaves your computer unless you send it.</p>
  <section class="panel"><h2>November 2026 — by category</h2>
    <div class="table-wrap"><table><thead><tr><th>Category</th><th class="num">Budget</th><th class="num">Spent</th><th class="num">Left / over</th></tr></thead><tbody>
    ${CATEGORIES.map((c) => { const s = byCat[c.id] || 0; const lim = st.budgets[c.id]; return `<tr><td>${esc(c.label)}</td><td class="num">${money0(lim)}</td><td class="num">${money0(s)}</td><td class="num ${s <= lim ? 'in' : 'out'}">${money0(lim - s)}</td></tr>`; }).join('')}
    <tr class="total"><td><strong>Total</strong></td><td class="num"><strong>${money0(totalBudget(st))}</strong></td><td class="num"><strong>${money0(spent)}</strong></td><td class="num"><strong>${money0(totalBudget(st) - spent)}</strong></td></tr>
    </tbody></table></div>
    <p>Income ${money0(income)} − spending ${money0(spent)} = <strong>${money0(income - spent)} left</strong> in November.</p>
  </section>
  <section class="panel"><h2>Last six months</h2>
    <table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Saved</th></tr></thead><tbody>
    ${MONTHS.map((m) => { const s = m.month === st.month ? spent : m.spent; return `<tr><td>${esc(m.label)} 2026</td><td class="num">${money0(m.income)}</td><td class="num">${money0(s)}</td><td class="num ${m.income - s >= 0 ? 'in' : 'out'}">${money0(m.income - s)}</td></tr>`; }).join('')}
    </tbody></table>
  </section>
  <section class="panel"><h2>Your data — export, import, reset</h2>
    <p>Everything lives in this browser. Export a backup before clearing browser data.</p>
    <p><button class="btn" id="export-csv">Download transactions (CSV)</button>
    <button class="btn" id="export-json">Download full backup (JSON)</button></p>
    <p><label>Restore a backup: <input type="file" id="import-json" accept="application/json,.json"></label></p>
    <p><button class="btn danger" id="reset-data">Reset to the sample household</button></p>
    <p class="hint" id="report-msg" aria-live="polite"></p>
  </section>`;
}

export function missing() {
  return `<h1>Page not found</h1><p>There is no page at this address. <a href="#/">Back to the dashboard</a>.</p>`;
}
