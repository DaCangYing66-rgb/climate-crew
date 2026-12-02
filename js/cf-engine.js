/* cashflow.exe engine v2 — works for any MG11 team.
 * Pure functions: a scenario (plain JSON) in, 36 months of numbers out. No DOM, no storage.
 *
 * Every line of the business is a "module item" (a product, a sales channel, a staff member, a loan…).
 * The engine simulates 36 months, then adds them up into the rows of the MG11 course template.
 * Years 2 and 3: each line has growth % for Y2 and Y3, or a direct override value.
 *
 * Check: the built-in example "card game (Climate Crew)" reproduces the team workbook
 * 2026-12-01_Climate_Crew_Cash_Flow_SAS.xlsx: M1 -7,326.36 | Y1 -1,243.15 | Y2 -700.34 | Y3 -157.54.
 * Works in the browser (window.CFEngine) and in Node (module.exports) for tests.
 */
(function (root) {
  "use strict";

  var N = 36;
  var IN_ROWS = ["sales", "credit", "loan", "capital", "otherIncome"];
  var OUT_ROWS = ["inventory", "rent", "salaries", "marketing", "utilities", "loanRepay", "equipment", "misc"];
  // Cost rows a user can pick. cf = cash-flow row, is = income-statement row (template has no insurance row in the cash flow)
  var COST_ROWS = {
    inventory: { cf: "inventory", is: "rawMaterials", label: "Purchase of Inventory / Materials" },
    rent: { cf: "rent", is: "rent", label: "Rent" },
    salaries: { cf: "salaries", is: "salaries", label: "Salaries & Wages" },
    marketing: { cf: "marketing", is: "marketing", label: "Marketing & Advertising" },
    utilities: { cf: "utilities", is: "utilities", label: "Utilities" },
    insurance: { cf: "misc", is: "insurance", label: "Insurance (cash flow: Miscellaneous)" },
    equipment: { cf: "equipment", is: "other", label: "Equipment Purchases" },
    directLabour: { cf: "misc", is: "directLabour", label: "Direct labour (cash flow: Miscellaneous)" },
    misc: { cf: "misc", is: "other", label: "Miscellaneous Expenses" }
  };
  var IN_TYPES = { loan: "Loan Proceeds", capital: "Owner's Capital Injection", otherIncome: "Other Income" };

  function num(x, d) { x = Number(x); return isFinite(x) ? x : (d || 0); }
  function has(x) { return x !== undefined && x !== null && x !== "" && isFinite(Number(x)); }
  function r2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }
  function on(x) { return x && x.enabled !== false; }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  // growth factor for year y (1..3): Y1 = 1, Y2 = 1+g2, Y3 = (1+g2)(1+g3)
  function gf(item, y) {
    var g2 = num(item.g2) / 100, g3 = num(item.g3) / 100;
    return y === 1 ? 1 : y === 2 ? 1 + g2 : (1 + g2) * (1 + g3);
  }
  // per-month volume in year y, month index mi (0..11) for lines with units/month, monthly override and year overrides
  function volume(item, key, y, mi) {
    if (y > 1 && has(item["y" + y])) return num(item["y" + y]);
    var base = item.monthly && has(item.monthly[mi]) ? num(item.monthly[mi]) : num(item[key]);
    return base * gf(item, y);
  }
  function active(item, m) { return m >= num(item.startMonth, 1) && (!has(item.endMonth) || m <= num(item.endMonth)); }

  function compute(s) {
    var vat = num(s.settings && s.settings.vatRate) / 100;          // 0 = no VAT charged (franchise en base)
    var social = num(s.settings && s.settings.socialPct) / 100;     // micro-entrepreneur levy on revenue
    var taxRate = num(s.settings && s.settings.taxRate) / 100;
    var opening = num(s.settings && s.settings.openingCash);

    var cf = {}; IN_ROWS.concat(OUT_ROWS).forEach(function (k) { cf[k] = zeros(N); });
    var is = {}; ["productSales", "serviceIncome", "rawMaterials", "directLabour", "rent", "salaries", "marketing", "utilities", "insurance", "other"]
      .forEach(function (k) { is[k] = zeros(N); });
    var vatOut = zeros(N), vatIn = zeros(N);     // VAT collected on sales / paid on purchases
    var revenueExVat = zeros(N);
    var unitsSold = zeros(N);
    var detail = [];

    function cost(row, m, amountGross, label, vatable) {
      if (!amountGross) return;
      var R = COST_ROWS[row] || COST_ROWS.misc;
      cf[R.cf][m - 1] += amountGross;
      var net = vatable !== false && vat ? amountGross / (1 + vat) : amountGross;
      if (vatable !== false && vat) vatIn[m - 1] += amountGross - net;
      if (R.is === "other") is.other[m - 1] -= net;             // expenses lower "Other Income / Expenses"
      else if (R.is !== "rawMaterials") is[R.is][m - 1] += net; // stock purchases reach the P&L through COGS
      if (label) detail.push({ label: label, row: R.cf, month: m, amount: amountGross });
    }
    // money received for a sale of `gross` (price incl. VAT) in month m, paid after `delay` months
    function sale(kind, m, gross, delay) {
      if (!gross) return;
      var net = vat ? gross / (1 + vat) : gross;
      vatOut[m - 1] += gross - net;
      revenueExVat[m - 1] += net;
      is[kind === "service" ? "serviceIncome" : "productSales"][m - 1] += net;
      var pm = m + Math.max(0, Math.round(num(delay)));
      if (pm <= N) cf[delay > 0 ? "credit" : "sales"][pm - 1] += gross;
    }

    var products = {}; (s.products || []).forEach(function (p) { products[p.id] = p; });
    var firstProduct = (s.products || [])[0] || { price: 0, unitCost: 0 };
    function prod(id) { return products[id] || firstProduct; }

    var subs = (s.subscriptions || []).map(function (sb) { return num(sb.startSubscribers); });
    for (var m = 1; m <= N; m++) {
      var y = Math.ceil(m / 12), mi = (m - 1) % 12;

      // 1. Sales channels (product x channel): revenue, platform fees, fulfilment, subscription
      (s.channels || []).forEach(function (ch) {
        if (!on(ch) || !active(ch, m)) return;
        var p = prod(ch.productId); if (!on(p)) return;
        var u = volume(ch, "unitsPerMonth", y, mi);
        var price = has(ch.price) ? num(ch.price) : num(p.price);
        sale("product", m, u * price, num(ch.creditMonths));
        unitsSold[m - 1] += u;
        is.rawMaterials[m - 1] += u * num(p.unitCost);
        cost(ch.feeRow || "misc", m, u * (price * num(ch.feePct) / 100 + num(ch.feeFixed)));
        cost(ch.fulfilRow || "misc", m, u * num(ch.fulfilPerUnit));
        cost(ch.feeRow || "misc", m, num(ch.subscription));
      });

      // 2. One-month sales events (markets, fairs)
      (s.events || []).forEach(function (ev) {
        if (!on(ev) || num(ev.month, 1) !== mi + 1) return;
        if (y > 1 && ev.repeatYearly === false) return;
        var p = prod(ev.productId);
        var u = num(ev.units) * gf(ev, y);
        var price = has(ev.price) ? num(ev.price) : num(p.price);
        sale("product", m, u * price, 0);
        unitsSold[m - 1] += u;
        is.rawMaterials[m - 1] += u * num(p.unitCost);
        cost(ev.costRow || "marketing", m, num(ev.cost) * gf(ev, y), ev.name + " costs");
      });

      // 3. Stock purchases (print runs, batches)
      (s.batches || []).forEach(function (b) {
        if (!on(b)) return;
        var p = prod(b.productId);
        var uc = has(b.unitCost) ? num(b.unitCost) : num(p.unitCost);
        var due = b.repeat === "yearly" ? (num(b.month, 1) === mi + 1) : (num(b.year, 1) === y && num(b.month, 1) === mi + 1);
        if (!due) return;
        var units = y === 1 ? num(b.units) : (has(b["y" + y]) ? num(b["y" + y]) : num(b.units) * gf(b, y));
        cost("inventory", m, units * uc, b.name + " (" + Math.round(units) + " x " + uc + ")");
      });

      // 4. Services and custom revenue lines (hours, clients, tickets…)
      (s.services || []).forEach(function (sv) {
        if (!on(sv) || !active(sv, m)) return;
        var u = volume(sv, "unitsPerMonth", y, mi);
        sale(sv.kind === "product" ? "product" : "service", m, u * num(sv.rate), num(sv.creditMonths));
        cost(sv.costRow || "directLabour", m, u * num(sv.costPerUnit));
      });

      // 5. Subscriptions: subscribers(t) = subscribers(t-1) x (1 - churn) + new(t)
      (s.subscriptions || []).forEach(function (sb, k) {
        if (!on(sb) || m < num(sb.startMonth, 1)) return;
        if (m > num(sb.startMonth, 1)) subs[k] = subs[k] * (1 - num(sb.churnPct) / 100);
        subs[k] += volume(sb, "newPerMonth", y, mi);
        sale("service", m, subs[k] * num(sb.fee), num(sb.creditMonths));
        cost(sb.costRow || "misc", m, subs[k] * num(sb.costPerSubscriber));
      });

      // 6. Staff: gross pay x headcount x (1 + employer charges), yearly raise
      (s.staff || []).forEach(function (st) {
        if (!on(st) || !active(st, m)) return;
        var pay = num(st.monthlyGross) * num(st.count, 1) * (1 + num(st.employerPct) / 100) * Math.pow(1 + num(st.raisePct) / 100, y - 1);
        cost("salaries", m, pay, null, false);
      });

      // 7. Fixed monthly costs (rent, insurance, software…)
      (s.fixed || []).forEach(function (fx) {
        if (!on(fx) || !active(fx, m)) return;
        var a = y > 1 && has(fx["y" + y]) ? num(fx["y" + y]) : num(fx.amount) * gf(fx, y);
        cost(fx.row || "misc", m, a, null, fx.vatable);
      });

      // 8. Free items: once (in a chosen year), every year, every month. Inflow rows are money in.
      (s.items || []).forEach(function (it) {
        if (!on(it)) return;
        var rec = it.recurrence || "once";
        var due = rec === "monthly" ? true : rec === "yearly" ? num(it.month, 1) === mi + 1 : (num(it.year, 1) === y && num(it.month, 1) === mi + 1);
        if (!due) return;
        var a = rec === "once" ? num(it.amount) : num(it.amount) * gf(it, y);
        if (IN_TYPES[it.row]) { cf[it.row][m - 1] += a; if (it.row === "otherIncome") is.other[m - 1] += a; detail.push({ label: it.name, row: it.row, month: m, amount: a }); }
        else cost(it.row, m, a, it.name, it.vatable);
      });

      // 9. Financing: loans (monthly annuity after a grace period), equity, grants, crowdfunding
      (s.financing || []).forEach(function (f) {
        if (!on(f)) return;
        var start = num(f.month, 1), amt = num(f.amount);
        if (f.type === "loan") {
          if (m === start) cf.loan[m - 1] += amt;
          var r = num(f.ratePct) / 100 / 12, n = Math.max(1, Math.round(num(f.termMonths, 12))), first = start + 1 + num(f.graceMonths);
          var pay = r ? amt * r / (1 - Math.pow(1 + r, -n)) : amt / n;
          if (m >= first && m < first + n) {
            var k = m - first; // balance before this payment
            var bal = r ? amt * Math.pow(1 + r, k) - pay * (Math.pow(1 + r, k) - 1) / r : amt - pay * k;
            cf.loanRepay[m - 1] += pay; is.other[m - 1] -= bal * r;
          } else if (m > start && m < first && r) { cf.loanRepay[m - 1] += amt * r; is.other[m - 1] -= amt * r; } // grace: interest only
        } else if (m === start) {
          var row = f.type === "equity" ? "capital" : "otherIncome";
          cf[row][m - 1] += amt; if (row === "otherIncome") is.other[m - 1] += amt;
        }
      });

      // 10. Pre-sale platform fee (pre-orders are part of normal sales; only the fee is extra)
      var ps = s.presale;
      if (ps && on(ps) && m === num(ps.month, 1)) {
        var pp = prod(ps.productId);
        cost(ps.feeRow || "misc", m, r2(num(ps.preorders) * num(pp.price) * num(ps.feePct) / 100), "Pre-sale fee", false);
      }
    }

    // 11. Micro-entrepreneur levy on revenue (paid the same month) -> Salaries & Wages
    if (social) for (var i = 0; i < N; i++) { var lv = revenueExVat[i] * social; cf.salaries[i] += lv; is.salaries[i] += lv; }

    // 12. VAT: what you collected minus what you paid, settled the next month (Miscellaneous)
    if (vat) for (var j = 0; j < N; j++) { var due = vatOut[j] - vatIn[j]; if (j + 1 < N) { cf[due >= 0 ? "misc" : "otherIncome"][j + 1] += Math.abs(due); } }

    // 13. Income statement per year, corporate tax with losses carried forward, tax paid in month 12
    var lossCarried = 0, isAnnual = [], isMonthlyY1 = {};
    Object.keys(is).forEach(function (k) { isMonthlyY1[k] = is[k].slice(0, 12); });
    for (var y = 1; y <= 3; y++) {
      var o = {}; Object.keys(is).forEach(function (k) { o[k] = sum(is[k].slice((y - 1) * 12, y * 12)); });
      o.otherIncomeExpenses = o.other;
      var revenue = o.productSales + o.serviceIncome, cogs = o.rawMaterials + o.directLabour;
      var opex = o.rent + o.salaries + o.marketing + o.utilities + o.insurance;
      var pbt = revenue - cogs - opex + o.other, taxable = pbt - lossCarried;
      if (taxable > 0) { o.tax = taxable * taxRate; lossCarried = 0; } else { o.tax = 0; lossCarried = pbt < 0 ? lossCarried - pbt : lossCarried - Math.max(0, pbt); }
      o.profitBeforeTax = pbt; o.netProfit = pbt - o.tax; o.revenue = revenue; o.cogs = cogs; o.opex = opex;
      if (o.tax > 0) cf.misc[y * 12 - 1] += o.tax;
      isAnnual.push(o);
    }

    // 14. Cash table: months 1-36, then Y1 monthly view and Y1-Y3 annual view
    var months = [], bal = opening;
    for (var t = 0; t < N; t++) {
      var inflow = IN_ROWS.reduce(function (a, k) { return a + cf[k][t]; }, 0);
      var outflow = OUT_ROWS.reduce(function (a, k) { return a + cf[k][t]; }, 0);
      var open = bal; bal += inflow - outflow;
      months.push({ opening: open, inflow: inflow, outflow: outflow, net: inflow - outflow, closing: bal });
    }
    var annual = [1, 2, 3].map(function (y) {
      var a = (y - 1) * 12, b = y * 12, totals = {};
      IN_ROWS.concat(OUT_ROWS).forEach(function (k) { totals[k] = sum(cf[k].slice(a, b)); });
      var inflow = IN_ROWS.reduce(function (q, k) { return q + totals[k]; }, 0), outflow = OUT_ROWS.reduce(function (q, k) { return q + totals[k]; }, 0);
      return { totals: totals, opening: months[a].opening, inflow: inflow, outflow: outflow, net: inflow - outflow, closing: months[b - 1].closing, unitsSold: sum(unitsSold.slice(a, b)) };
    });
    var rowsY1 = {}; IN_ROWS.concat(OUT_ROWS).forEach(function (k) { rowsY1[k] = cf[k].slice(0, 12); });
    var low = months.reduce(function (acc, x, i) { return x.closing < acc.v ? { v: x.closing, m: i + 1 } : acc; }, { v: Infinity, m: 0 });
    var firstPositiveCumulative = null; for (var q = 0; q < N; q++) { if (months[q].closing >= 0 && q > 0 && months[q - 1].closing < 0) { firstPositiveCumulative = q + 1; break; } }
    var printed = sum((s.batches || []).filter(function (b) { return on(b) && (b.repeat === "yearly" || num(b.year, 1) === 1); }).map(function (b) { return num(b.units); }));

    return {
      cf: cf, is: is, months: months, annual: annual, rowsY1: rowsY1, incomeMonthly: isMonthlyY1, incomeAnnual: isAnnual, detail: detail,
      summary: {
        lowPoint: low.v, lowMonth: low.m, y1End: annual[0].closing, y2End: annual[1].closing, y3End: annual[2].closing,
        y1Costs: annual[0].outflow, y1Revenue: annual[0].inflow, cashPositiveMonth: firstPositiveCumulative,
        unitsSoldY1: annual[0].unitsSold, printedY1: printed, hasStock: (s.batches || []).some(on)
      }
    };
  }

  // ---------- templates ----------
  var ALL_MODULES = ["products", "channels", "events", "batches", "presale", "services", "subscriptions", "staff", "fixed", "items", "financing", "monthly", "tax"];
  function blank(opts) {
    opts = opts || {};
    var mods = {}; ALL_MODULES.forEach(function (k) { mods[k] = !!(opts.modules && opts.modules[k]); });
    mods.items = true; mods.tax = true;
    return {
      schema: 2, id: "new", name: opts.company || "My company", builtIn: false, note: "",
      meta: { company: opts.company || "", team: opts.team || "" },
      settings: { openingCash: 0, taxRate: 0, vatRate: 0, socialPct: 0 },
      modules: mods, products: [], channels: [], events: [], batches: [], services: [], subscriptions: [], staff: [], fixed: [], items: [], financing: [],
      presale: { enabled: false, preorders: 0, feePct: 8, month: 1, productId: "" }
    };
  }
  function cardGame() {
    return {
      schema: 2, id: "ex-cardgame", name: "Example · card game (Climate Crew)", builtIn: true,
      note: "Climate Crew BP final (1 Dec 2026): SAS, 517 pre-orders inside 920 games, Ulule fee in, VAT on printing out. Reproduces the team workbook.",
      meta: { company: "Climate Crew", team: "BS2 T4" },
      settings: { openingCash: 0, taxRate: 0, vatRate: 0, socialPct: 0 },
      modules: { products: true, channels: true, events: true, batches: true, presale: true, services: false, subscriptions: false, staff: false, fixed: false, items: true, financing: false, monthly: true, tax: true },
      products: [{ id: "p1", name: "Climate Crew card game", enabled: true, price: 14.99, unitCost: 6.45 }],
      channels: [
        { id: "web", name: "Website (Stripe)", enabled: true, productId: "p1", unitsPerMonth: 20, feePct: 1.5, feeFixed: 0.25, fulfilPerUnit: 4.71, subscription: 0, monthly: [], g2: 0, g3: 0 },
        { id: "amz", name: "Amazon (FBA)", enabled: true, productId: "p1", unitsPerMonth: 20, feePct: 15, feeFixed: 0.99, fulfilPerUnit: 4.71, subscription: 0, monthly: [], g2: 0, g3: 0 },
        { id: "fnac", name: "Fnac marketplace", enabled: true, productId: "p1", unitsPerMonth: 20, feePct: 12, feeFixed: 0, fulfilPerUnit: 4.71, subscription: 49.99, monthly: [], g2: 0, g3: 0 }
      ],
      events: [{ id: "xmas", name: "Christmas markets", enabled: true, productId: "p1", month: 9, units: 200, cost: 1937.02, costRow: "marketing", repeatYearly: true, g2: 0, g3: 0 }],
      batches: [{ id: "b1", name: "Print run", enabled: true, productId: "p1", units: 920, month: 1, year: 1, repeat: "yearly", g2: 0, g3: 0 }],
      presale: { enabled: true, preorders: 517, feePct: 8, month: 1, productId: "p1", feeRow: "misc" },
      services: [], subscriptions: [], staff: [], fixed: [],
      items: [
        { id: "flyers", name: "Flyers (A6, 6,000)", enabled: true, row: "marketing", amount: 62.98, month: 1, year: 1, recurrence: "yearly", vatable: false },
        { id: "inpi", name: "INPI trademark", enabled: true, row: "misc", amount: 190, month: 1, year: 1, recurrence: "once", vatable: false },
        { id: "en71", name: "EN71 safety test", enabled: true, row: "misc", amount: 684, month: 1, year: 1, recurrence: "once", vatable: false },
        { id: "sas", name: "SAS set-up", enabled: true, row: "misc", amount: 291.96, month: 1, year: 1, recurrence: "once", vatable: false }
      ],
      financing: []
    };
  }
  function ludu(cost, units, id, name, note) {
    var s = cardGame(); s.id = id; s.name = name; s.note = note;
    s.products[0].unitCost = cost; s.batches[0].units = units; return s;
  }
  var EXAMPLES = [
    cardGame(),
    ludu(5, 920, "ex-ludu5", "Example · card game, printer at €5", "Climate Crew BP 7.2: printing at Ludufactur, EUR 5.00 per game (oral estimate)."),
    ludu(3, 1000, "ex-ludu3", "Example · card game, 1,000 games at €3", "Climate Crew BP 7.2: 1,000 games at EUR 3.00 at Ludufactur (oral estimate). Sales stay 920.")
  ];

  // v1 scenarios (saved before 2 Dec 2026) -> v2
  function migrate(old) {
    if (!old || old.schema === 2) return old;
    var s = blank({ company: old.name, team: "" });
    s.id = old.id; s.name = old.name; s.note = old.note || ""; s.builtIn = false;
    s.modules = { products: true, channels: true, events: true, batches: true, presale: true, services: false, subscriptions: false, staff: false, fixed: false, items: true, financing: false, monthly: true, tax: true };
    s.settings.openingCash = num(old.openingCash); s.settings.taxRate = num(old.taxRate);
    s.products = [{ id: "p1", name: "Product", enabled: true, price: num(old.product && old.product.price), unitCost: num(old.print && old.print.unitCost) }];
    s.channels = (old.channels || []).map(function (c) { var n = JSON.parse(JSON.stringify(c)); n.productId = "p1"; n.g2 = 0; n.g3 = 0; return n; });
    s.events = (old.events || []).map(function (e) { var n = JSON.parse(JSON.stringify(e)); n.productId = "p1"; n.g2 = 0; n.g3 = 0; return n; });
    if (old.print) s.batches = [{ id: "b1", name: "Print run", enabled: old.print.enabled !== false, productId: "p1", units: num(old.print.units), month: num(old.print.month, 1), year: 1, repeat: num(old.print.reprintUnits) === num(old.print.units) ? "yearly" : "once", g2: 0, g3: 0 }];
    if (old.print && num(old.print.reprintUnits) !== num(old.print.units) && num(old.print.reprintUnits) > 0) {
      [2, 3].forEach(function (y) { s.batches.push({ id: "b" + y, name: "Reprint", enabled: true, productId: "p1", units: num(old.print.reprintUnits), month: num(old.print.month, 1), year: y, repeat: "once" }); });
    }
    if (old.presale) { s.presale = JSON.parse(JSON.stringify(old.presale)); s.presale.productId = "p1"; }
    s.items = (old.items || []).map(function (it) { var n = JSON.parse(JSON.stringify(it)); n.year = 1; n.vatable = false; return n; });
    return s;
  }

  var api = { compute: compute, examples: EXAMPLES, blank: blank, migrate: migrate, r2: r2, N: N,
    IN_ROWS: IN_ROWS, OUT_ROWS: OUT_ROWS, COST_ROWS: COST_ROWS, IN_TYPES: IN_TYPES, ALL_MODULES: ALL_MODULES };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CFEngine = api;
})(typeof window !== "undefined" ? window : this);
