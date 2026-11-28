// Sample data for Hearth & Ledger. Every figure here is an EXAMPLE for a
// fictional sample household (two earners, one child), so the site shows
// real-looking numbers on first load. The user replaces them with their own
// figures; everything is then stored in the browser's localStorage.

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', color: '#2f6f5e', budget: 1850 },
  { id: 'groceries', label: 'Groceries', color: '#4c9a6a', budget: 720 },
  { id: 'utilities', label: 'Utilities', color: '#7fb069', budget: 310 },
  { id: 'transport', label: 'Transport', color: '#d9a441', budget: 380 },
  { id: 'dining', label: 'Dining out', color: '#c96f4a', budget: 240 },
  { id: 'health', label: 'Health', color: '#5b8dbf', budget: 180 },
  { id: 'kids', label: 'Kids & school', color: '#8a6fb8', budget: 260 },
  { id: 'fun', label: 'Fun & streaming', color: '#c65d7b', budget: 150 },
  { id: 'clothing', label: 'Clothing', color: '#6b7c93', budget: 120 },
  { id: 'savings', label: 'Savings', color: '#2f6f5e', budget: 800 },
  { id: 'other', label: 'Other', color: '#9aa5b1', budget: 100 },
];

export const MONTHS = [
  { month: '2026-06', label: 'Jun', income: 6400, spent: 4810 },
  { month: '2026-07', label: 'Jul', income: 6400, spent: 5230 },
  { month: '2026-08', label: 'Aug', income: 6550, spent: 4980 },
  { month: '2026-09', label: 'Sep', income: 6400, spent: 5120 },
  { month: '2026-10', label: 'Oct', income: 6400, spent: 4895 },
  { month: '2026-11', label: 'Nov', income: 6400, spent: 0 }, // Nov fills in from transactions
];

// Transactions are dated November 2026 (the sample month). Positive amounts
// are money in, negative are money out.
export function sampleTransactions() {
  return [
    { id: 't01', date: '2026-11-01', desc: 'Salary — Maya (teacher)', cat: 'income', amount: 3650 },
    { id: 't02', date: '2026-11-01', desc: 'Salary — Jordan (nurse, part-time)', cat: 'income', amount: 2750 },
    { id: 't03', date: '2026-11-01', desc: 'Rent', cat: 'housing', amount: -1850 },
    { id: 't04', date: '2026-11-02', desc: 'Weekly shop — GreenMart', cat: 'groceries', amount: -186.40 },
    { id: 't05', date: '2026-11-03', desc: 'Electricity bill', cat: 'utilities', amount: -142.10 },
    { id: 't06', date: '2026-11-04', desc: 'Bus passes (2)', cat: 'transport', amount: -96 },
    { id: 't07', date: '2026-11-05', desc: 'Kids’ swimming lessons', cat: 'kids', amount: -85 },
    { id: 't08', date: '2026-11-07', desc: 'Weekly shop — GreenMart', cat: 'groceries', amount: -164.75 },
    { id: 't09', date: '2026-11-08', desc: 'Pizza night', cat: 'dining', amount: -42.50 },
    { id: 't10', date: '2026-11-10', desc: 'Internet + phones', cat: 'utilities', amount: -118 },
    { id: 't11', date: '2026-11-11', desc: 'Petrol', cat: 'transport', amount: -58.20 },
    { id: 't12', date: '2026-11-13', desc: 'Pharmacy — prescriptions', cat: 'health', amount: -46.80 },
    { id: 't13', date: '2026-11-14', desc: 'Weekly shop — GreenMart', cat: 'groceries', amount: -178.90 },
    { id: 't14', date: '2026-11-15', desc: 'Cinema — family film', cat: 'fun', amount: -38 },
    { id: 't15', date: '2026-11-16', desc: 'School trip contribution', cat: 'kids', amount: -60 },
    { id: 't16', date: '2026-11-18', desc: 'Winter coats (2)', cat: 'clothing', amount: -112 },
    { id: 't17', date: '2026-11-20', desc: 'Weekly shop — GreenMart', cat: 'groceries', amount: -171.30 },
    { id: 't18', date: '2026-11-21', desc: 'Streaming subscriptions', cat: 'fun', amount: -27.98 },
    { id: 't19', date: '2026-11-22', desc: 'Dentist check-up', cat: 'health', amount: -65 },
    { id: 't20', date: '2026-11-24', desc: 'Takeaway — Thai', cat: 'dining', amount: -34.60 },
    { id: 't21', date: '2026-11-25', desc: 'Transfer to emergency fund', cat: 'savings', amount: -500 },
    { id: 't22', date: '2026-11-26', desc: 'Sold old bike', cat: 'income', amount: 120 },
    { id: 't23', date: '2026-11-27', desc: 'Weekly shop — GreenMart', cat: 'groceries', amount: -159.55 },
  ];
}

export function sampleGoals() {
  return [
    { id: 'g1', name: 'Emergency fund', target: 6000, saved: 4250, note: '3 months of essential bills' },
    { id: 'g2', name: 'Family holiday — coast trip', target: 1800, saved: 640, note: 'Next summer, 5 nights away' },
    { id: 'g3', name: 'New fridge', target: 950, saved: 310, note: 'Current one is 11 years old' },
  ];
}

export function sampleState() {
  const budgets = {};
  for (const c of CATEGORIES) budgets[c.id] = c.budget;
  return {
    household: 'The Alvarez household',
    month: '2026-11',
    monthLabel: 'November 2026',
    budgets,
    transactions: sampleTransactions(),
    goals: sampleGoals(),
  };
}
