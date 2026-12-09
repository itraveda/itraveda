// Read-only expense sheet for partners: /share/expenses/<token>  (add ?csv=1 for a CSV that Google Sheets can load with IMPORTDATA).
// The link works only while the token in Admin -> Expenses is switched on. Anyone with the link can read it, so share it only with partners.
import { esc, inr, safeEq } from '../../../lib/util.js';
import { getSettings } from '../../../lib/settings.js';
import { expenseReport, expenseCsv } from '../../../lib/expenses.js';
import { page, notFound } from '../../../lib/layout.js';

export async function onRequest(ctx) {
  const S = await getSettings(ctx.env, true), tok = S.exp_token || '';
  if (!tok || !safeEq(String(ctx.params.t || ''), tok)) return notFound(ctx, 'Page');
  const r = await expenseReport(ctx.env.DB);
  if (new URL(ctx.request.url).searchParams.get('csv')) return new Response(expenseCsv(r), { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
  const sum = [['Sales (after discounts)', r.revenue], ['Product making cost of items sold', -r.cogs], ['Expenses entered', -r.manual], ['Profit', r.profit]];
  return page(ctx, {
    title: 'Expense sheet | Itraveda', desc: 'Expense sheet', noindex: true, cache: 0, path: '/share/expenses/x',
    body: `<section class="wrap pad"><h1>Itraveda expense sheet</h1><p class="muted">Read-only view for partners. Orders ${r.orders} · items sold ${r.units}${r.noCost ? ` · ${r.noCost} items sold have no making cost entered yet` : ''}.</p>
<div class="box"><table class="tbl">${sum.map(([k, v], i) => `<tr${i === 3 ? ' class="tot"' : ''}><td>${k}</td><td class="r">${v < 0 ? '−' : ''}${inr(Math.abs(v))}</td></tr>`).join('')}</table>
<p class="fine">For information: coupon discounts given ${inr(r.coupon)} · wallet money used ${inr(r.wallet)} · wallet money still unspent ${inr(r.walletOutstanding)}.</p></div>
<h2 style="margin-top:24px">Expenses by type</h2><div class="box"><table class="tbl">${Object.entries(r.byCat).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${inr(v)}</td></tr>`).join('') || '<tr><td>No expenses entered yet</td><td></td></tr>'}</table></div>
<h2 style="margin-top:24px">All entries</h2><div style="overflow-x:auto"><table class="tbl"><tr><th>Date</th><th>Type</th><th>Product</th><th>Note</th><th class="r">Amount</th></tr>${r.rows.map(x => `<tr><td>${esc(x.day)}</td><td>${esc(x.category)}</td><td>${esc(x.pname ? x.pname + (x.psize ? ' ' + x.psize : '') : '')}</td><td>${esc(x.note)}</td><td class="r">${inr(x.amount)}</td></tr>`).join('')}</table></div></section>`
  });
}
