// Hearth & Ledger: router, state and every control's behaviour.
// State lives in localStorage under one key (guarded: the site still works
// in a browser that blocks storage). Hash routes: #/ #/transactions
// #/budgets #/goals #/planner #/reports.

import { sampleState } from './data.js';
import { drawBars, drawDonut } from './charts.js';
import { CATEGORIES, MONTHS } from './data.js';
import * as views from './views.js';

const KEY = 'hearth-ledger-v1';
const app = document.getElementById('app');

let state = load();
let txFilter = { cat: '', type: '', q: '' };

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && parsed.budgets) return parsed;
    }
  } catch { /* storage unavailable or corrupt — fall through to sample */ }
  return sampleState();
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* read-only session */ }
}

const uid = () => 'u' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const money0 = views.money0;

function route() {
  const hash = location.hash || '#/';
  const path = hash.replace(/^#\/?/, '').split('/')[0] || 'dashboard';
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const name = a.getAttribute('data-nav');
    a.classList.toggle('active', name === path || (path === 'dashboard' && name === 'dashboard'));
    if (a.classList.contains('active')) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  window.__shotReady = false;
  if (path === 'transactions') app.innerHTML = views.transactions(state, txFilter);
  else if (path === 'budgets') app.innerHTML = views.budgets(state);
  else if (path === 'goals') app.innerHTML = views.goals(state);
  else if (path === 'planner') app.innerHTML = views.planner(state);
  else if (path === 'reports') app.innerHTML = views.reports(state);
  else if (path === 'dashboard') app.innerHTML = views.dashboard(state);
  else app.innerHTML = views.missing();
  afterRender(path);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function afterRender(path) {
  if (path === 'dashboard' || path === '') {
    const donut = document.getElementById('donut');
    if (donut) {
      const byCat = views.spentByCat(state);
      drawDonut(donut, CATEGORIES.map((c) => ({ ...c, value: byCat[c.id] || 0 })).filter((s) => s.value > 0));
    }
    const bars = document.getElementById('bars');
    if (bars) {
      drawBars(bars, MONTHS.map((m) => (m.month === state.month ? { ...m, spent: views.spentOf(state) } : m)));
    }
  }
  if (path === 'planner') wirePlanner();
  if (path === 'reports') wireReports();
  if (path === 'transactions') wireTransactions();
}

// ---- planner: sliders always sum to 100 ----
function wirePlanner() {
  const incomeEl = document.getElementById('plan-income');
  const needsEl = document.getElementById('plan-needs');
  const wantsEl = document.getElementById('plan-wants');
  const saveEl = document.getElementById('plan-save');
  const out = document.getElementById('plan-out');
  if (!incomeEl || !out) return;
  const update = (changed) => {
    let n = +needsEl.value;
    let w = +wantsEl.value;
    let s = +saveEl.value;
    if (changed === 'needs') { w = Math.max(10, 100 - n - s); wantsEl.value = w; }
    if (changed === 'wants') { s = Math.max(5, 100 - n - w); saveEl.value = s; }
    if (changed === 'save') { w = Math.max(10, 100 - n - s); wantsEl.value = w; }
    const total = n + w + s;
    if (total !== 100) { s = 100 - n - w; saveEl.value = s; }
    document.getElementById('plan-needs-out').textContent = needsEl.value + '%';
    document.getElementById('plan-wants-out').textContent = wantsEl.value + '%';
    document.getElementById('plan-save-out').textContent = saveEl.value + '%';
    const inc = Math.max(0, +incomeEl.value || 0);
    out.innerHTML = `
      <article class="card"><span>Needs · ${needsEl.value}%</span><strong>${money0((inc * needsEl.value) / 100)}</strong><small>rent, groceries, bills, transport</small></article>
      <article class="card"><span>Wants · ${wantsEl.value}%</span><strong>${money0((inc * wantsEl.value) / 100)}</strong><small>eating out, fun, clothes</small></article>
      <article class="card good"><span>Savings · ${saveEl.value}%</span><strong>${money0((inc * saveEl.value) / 100)}</strong><small>goals + emergency fund</small></article>`;
  };
  needsEl.addEventListener('input', () => update('needs'));
  wantsEl.addEventListener('input', () => update('wants'));
  saveEl.addEventListener('input', () => update('save'));
  incomeEl.addEventListener('input', () => update());
  update();
}

// ---- transactions: add, delete, filter ----
function wireTransactions() {
  const form = document.getElementById('tx-form');
  const msg = document.getElementById('tx-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const amount = Math.abs(parseFloat(fd.get('amount')));
    if (!amount || amount <= 0) { msg.textContent = 'Enter an amount above $0.'; return; }
    state.transactions.push({
      id: uid(),
      date: String(fd.get('date') || '2026-11-28'),
      desc: String(fd.get('desc') || '').trim().slice(0, 80),
      cat: String(fd.get('cat')),
      amount: fd.get('type') === 'in' ? amount : -amount,
    });
    save();
    msg.textContent = 'Added. The dashboard and budgets already include it.';
    form.reset();
    form.querySelector('[name="date"]').value = '2026-11-28';
    route();
  });
  const cat = document.getElementById('tx-filter-cat');
  const type = document.getElementById('tx-filter-type');
  const q = document.getElementById('tx-filter-q');
  cat.value = txFilter.cat;
  type.value = txFilter.type;
  cat.addEventListener('change', () => { txFilter.cat = cat.value; route(); });
  type.addEventListener('change', () => { txFilter.type = type.value; route(); });
  q.addEventListener('input', () => { txFilter.q = q.value; route(); const nq = document.getElementById('tx-filter-q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); });
}

// ---- reports: CSV/JSON export, JSON import, reset ----
function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function wireReports() {
  const msg = document.getElementById('report-msg');
  document.getElementById('export-csv').addEventListener('click', () => {
    const head = 'date,description,category,amount_usd\n';
    const body = [...state.transactions].sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((t) => [t.date, `"${t.desc.replace(/"/g, '""')}"`, t.cat, t.amount.toFixed(2)].join(',')).join('\n');
    download('hearth-ledger-transactions.csv', head + body + '\n', 'text/csv');
    msg.textContent = 'CSV downloaded.';
  });
  document.getElementById('export-json').addEventListener('click', () => {
    download('hearth-ledger-backup.json', JSON.stringify(state, null, 2), 'application/json');
    msg.textContent = 'Backup downloaded.';
  });
  document.getElementById('import-json').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.transactions) || !parsed.budgets) throw new Error('bad file');
        state = parsed;
        save();
        msg.textContent = 'Backup restored.';
        route();
      } catch {
        msg.textContent = 'That file is not a Hearth & Ledger backup — nothing changed.';
      }
    };
    reader.readAsText(file);
  });
  document.getElementById('reset-data').addEventListener('click', () => {
    if (window.confirm('Reset everything to the sample household’s example figures? Your own entries will be lost.')) {
      state = sampleState();
      txFilter = { cat: '', type: '', q: '' };
      save();
      route();
    }
  });
}

// ---- delegated submit/click handling for budgets + goals ----
document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.classList.contains('budget-form')) {
    e.preventDefault();
    const cat = form.getAttribute('data-cat');
    const limit = Math.max(0, parseFloat(new FormData(form).get('limit')) || 0);
    state.budgets[cat] = limit;
    save();
    route();
  }
  if (form.classList.contains('contribute-form')) {
    e.preventDefault();
    const goal = state.goals.find((g) => g.id === form.getAttribute('data-goal'));
    const amount = Math.max(0, parseFloat(new FormData(form).get('amount')) || 0);
    if (goal && amount > 0) {
      goal.saved = Math.round((goal.saved + amount) * 100) / 100;
      save();
      route();
    }
  }
  if (form.id === 'goal-form') {
    e.preventDefault();
    const fd = new FormData(form);
    state.goals.push({
      id: uid(),
      name: String(fd.get('name') || '').trim().slice(0, 60) || 'New goal',
      target: Math.max(1, parseFloat(fd.get('target')) || 100),
      saved: Math.max(0, parseFloat(fd.get('saved')) || 0),
      note: String(fd.get('note') || '').trim().slice(0, 80),
    });
    save();
    route();
  }
});

document.addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  if (del) {
    state.transactions = state.transactions.filter((t) => t.id !== del.getAttribute('data-del'));
    save();
    route();
    return;
  }
  const gdel = e.target.closest('[data-goal-del]');
  if (gdel) {
    if (window.confirm('Remove this savings goal?')) {
      state.goals = state.goals.filter((g) => g.id !== gdel.getAttribute('data-goal-del'));
      save();
      route();
    }
  }
});

window.addEventListener('hashchange', route);
route();
