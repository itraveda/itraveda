// Expense sheet numbers. Orders, coupon cost, wallet money used and product cost are worked out from the orders automatically;
// everything else (marketing, packing, shipping you paid, raw material ...) is typed into Admin -> Expenses.
import { sqlNow } from './util.js';
export const EXP_CATS = ['Making cost', 'Raw material', 'Packing', 'Shipping paid to courier', 'Marketing / Ads', 'Coupon cost', 'Payment gateway fee', 'Photography', 'Salary', 'Rent', 'Other'];
const OK = "('paid','placed','shipped','delivered')";

export async function expenseReport(D) {
  const rows = (await D.prepare('select e.id,e.day,e.category,e.amount,e.note,e.product_id,p.name as pname,p.size as psize from expenses e left join products p on p.id=e.product_id order by e.day desc,e.id desc limit 3000').all()).results;
  const orders = (await D.prepare(`select items,total,discount,wallet_used,ship,prepaid_off from orders where status in ${OK}`).all()).results;
  const cost = new Map((await D.prepare('select id,cost from products').all()).results.map(p => [p.id, p.cost || 0]));
  let revenue = 0, cogs = 0, coupon = 0, wallet = 0, shipCollected = 0, prepaid = 0, units = 0, noCost = 0;
  for (const o of orders) {
    revenue += o.total; coupon += o.discount || 0; wallet += o.wallet_used || 0; shipCollected += o.ship || 0; prepaid += o.prepaid_off || 0;
    for (const i of JSON.parse(o.items || '[]')) { const c = cost.get(+i.id) || 0; cogs += c * i.q; units += i.q; if (!c) noCost += i.q; }
  }
  const byCat = {}; let manual = 0;
  for (const r of rows) { byCat[r.category] = (byCat[r.category] || 0) + r.amount; manual += r.amount; }
  const out = (await D.prepare("select coalesce(sum(left),0) as b from wallet_lots where left>0 and (exp='' or exp>?)").bind(sqlNow()).first())?.b || 0;
  return { rows, byCat, manual, orders: orders.length, units, revenue, cogs, coupon, wallet, shipCollected, prepaid, noCost, walletOutstanding: out, profit: revenue - cogs - manual };
}
const q = v => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; // safe against spreadsheet formulas
export function expenseCsv(r) {
  const L = [['Date', 'Category', 'Product', 'Note', 'Amount (Rs)']];
  for (const x of r.rows) L.push([x.day, x.category, x.pname ? x.pname + (x.psize ? ' ' + x.psize : '') : '', x.note, x.amount]);
  L.push([], ['SUMMARY'], ['Sales (after discounts)', '', '', '', r.revenue], ['Product making cost of items sold', '', '', '', r.cogs], ['Expenses entered', '', '', '', r.manual],
    ['Profit = sales - product cost - expenses', '', '', '', r.profit], [], ['For information'], ['Coupon discounts given', '', '', '', r.coupon], ['Wallet money used by customers', '', '', '', r.wallet],
    ['Wallet money still unspent', '', '', '', r.walletOutstanding], ['Orders', '', '', '', r.orders], ['Items sold', '', '', '', r.units]);
  for (const [k, v] of Object.entries(r.byCat)) L.push(['Expenses: ' + k, '', '', '', v]);
  return L.map(l => l.map(q).join(',')).join('\n');
}
