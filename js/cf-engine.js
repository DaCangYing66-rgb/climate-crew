/* Climate Crew cash-flow engine.
 * Pure functions: scenario (plain JSON) in, numbers out. No DOM, no storage.
 * Reproduces the team workbook "2026-12-01_Climate_Crew_Cash_Flow_SAS.xlsx":
 *   M1 -7,326.36 | Y1 -1,243.15 | Y2 -700.34 | Y3 -157.54
 * Works in the browser (window.CFEngine) and in Node (module.exports) for tests.
 */
(function (root) {
  "use strict";

  // Rows of the course template (Cash Flow Forecast sheet), in order.
  var OUT_ROWS = ["inventory", "rent", "salaries", "marketing", "utilities", "loanRepay", "equipment", "misc"];
  var IN_ROWS = ["sales", "credit", "loan", "capital", "otherIncome"];
  var CATEGORY_LABELS = {
    inventory: "Purchase of Inventory / Materials", rent: "Rent", salaries: "Salaries & Wages",
    marketing: "Marketing & Advertising", utilities: "Utilities", loanRepay: "Loan Repayments",
    equipment: "Equipment Purchases", misc: "Miscellaneous Expenses",
    loan: "Loan Proceeds", capital: "Owner's Capital Injection", otherIncome: "Other Income"
  };

  function r2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }
  function num(x, d) { x = Number(x); return isFinite(x) ? x : (d || 0); }

  // Units a channel sells in month m (1..12): per-month override wins over the flat number.
  function channelUnits(ch, m) {
    if (ch.monthly && ch.monthly[m - 1] !== undefined && ch.monthly[m - 1] !== null && ch.monthly[m - 1] !== "") {
      return num(ch.monthly[m - 1]);
    }
    return num(ch.unitsPerMonth);
  }

  // One year of monthly flows. year = 1, 2 or 3. One-off items only count in year 1.
  function yearFlows(s, year) {
    var price = num(s.product.price);
    var unitCost = num(s.print.unitCost);
    var rows = {}; IN_ROWS.concat(OUT_ROWS).forEach(function (k) { rows[k] = zeros(12); });
    var unitsSold = zeros(12);
    var detail = []; // {label,row,month,amount} for the assumptions sheet

    function add(row, m, amount, label) {
      if (!amount) return;
      rows[row][m - 1] += amount;
      if (label) detail.push({ label: label, row: row, month: m, amount: amount, year: year });
    }

    // Sales channels: revenue, platform fees, fulfilment, subscriptions -> misc (as in the team workbook)
    (s.channels || []).forEach(function (ch) {
      if (ch.enabled === false) return;
      for (var m = 1; m <= 12; m++) {
        var u = channelUnits(ch, m);
        var p = ch.price !== undefined && ch.price !== "" ? num(ch.price) : price;
        add("sales", m, u * p);
        unitsSold[m - 1] += u;
        add(ch.feeRow || "misc", m, u * (p * num(ch.feePct) / 100 + num(ch.feeFixed)));
        add(ch.fulfilRow || "misc", m, u * num(ch.fulfilPerUnit));
        add(ch.feeRow || "misc", m, num(ch.subscription));
      }
    });

    // Sales events (e.g. Christmas markets): units at a price in one month, with their own costs
    (s.events || []).forEach(function (ev) {
      if (ev.enabled === false) return;
      if (year > 1 && ev.repeatYearly === false) return;
      var m = num(ev.month, 1);
      var p = ev.price !== undefined && ev.price !== "" ? num(ev.price) : price;
      add("sales", m, num(ev.units) * p, ev.name + " sales");
      unitsSold[m - 1] += num(ev.units);
      add(ev.costRow || "marketing", m, num(ev.cost), ev.name + " costs");
    });

    // Print run: year 1 = first run, years 2-3 = reprint
    var pr = s.print;
    if (pr.enabled !== false) {
      var units = year === 1 ? num(pr.units) : num(pr.reprintUnits);
      add("inventory", num(pr.month, 1), units * unitCost, (year === 1 ? "Print run " : "Reprint ") + units + " x " + unitCost);
    }

    // Pre-sale platform fee (Ulule): pre-orders are part of normal sales; only the fee is a cost
    var ps = s.presale;
    if (ps && ps.enabled !== false && year === 1) {
      var fee = num(ps.preorders) * price * num(ps.feePct) / 100;
      add(ps.feeRow || "misc", num(ps.month, 1), r2(fee), "Pre-sale fee " + ps.feePct + "% of " + ps.preorders + " x " + price);
    }

    // Free cost / income items
    (s.items || []).forEach(function (it) {
      if (it.enabled === false) return;
      var rec = it.recurrence || "once";
      if (rec === "once" && year > 1) return;
      var amount = num(it.amount);
      if (rec === "monthly") { for (var m = 1; m <= 12; m++) add(it.row, m, amount, it.name); }
      else add(it.row, num(it.month, 1), amount, it.name);
    });

    return { rows: rows, unitsSold: unitsSold, detail: detail };
  }

  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  function compute(s) {
    var years = [1, 2, 3].map(function (y) { return yearFlows(s, y); });
    var opening = num(s.openingCash);
    var unitCost = num(s.print.unitCost);
    var taxRate = num(s.taxRate) / 100;

    // Income statement (accrual view), built BEFORE tax is added to the cash rows.
    // COGS = units sold x unit print cost; other line = misc + equipment (template has no own row).
    function income(yf) {
      return {
        productSales: yf.rows.sales.slice(), serviceIncome: yf.rows.otherIncome.slice(),
        rawMaterials: yf.unitsSold.map(function (u) { return u * unitCost; }), directLabour: zeros(12),
        rent: yf.rows.rent.slice(), salaries: yf.rows.salaries.slice(), marketing: yf.rows.marketing.slice(),
        utilities: yf.rows.utilities.slice(), insurance: zeros(12),
        otherIncomeExpenses: yf.rows.misc.map(function (v, i) { return -(v + yf.rows.equipment[i]); })
      };
    }
    var isYears = years.map(income);
    var lossCarried = 0; // French rule: a loss is carried forward against later profits
    var isAnnual = isYears.map(function (is) {
      var o = {}; Object.keys(is).forEach(function (k) { o[k] = sum(is[k]); });
      var revenue = o.productSales + o.serviceIncome;
      var gross = revenue - o.rawMaterials - o.directLabour;
      var opex = o.rent + o.salaries + o.marketing + o.utilities + o.insurance;
      var pbt = gross - opex + o.otherIncomeExpenses;
      var taxable = pbt - lossCarried;
      if (taxable > 0) { o.tax = taxable * taxRate; lossCarried = 0; }
      else { o.tax = 0; lossCarried = pbt < 0 ? lossCarried - pbt : lossCarried - Math.max(0, pbt); }
      o.profitBeforeTax = pbt; o.netProfit = pbt - o.tax; o.lossCarriedForward = lossCarried;
      return o;
    });
    // Tax is paid in month 12 of the year it is due, under Miscellaneous (template has no tax row).
    years.forEach(function (yf, i) {
      var t = isAnnual[i].tax;
      if (t > 0) { yf.rows.misc[11] += t; yf.detail.push({ label: "Corporate tax", row: "misc", month: 12, amount: t, year: i + 1 }); }
    });

    // Monthly table (year 1)
    var y1 = years[0];
    var months = [];
    var bal = opening;
    for (var m = 0; m < 12; m++) {
      var inflow = IN_ROWS.reduce(function (t, k) { return t + y1.rows[k][m]; }, 0);
      var outflow = OUT_ROWS.reduce(function (t, k) { return t + y1.rows[k][m]; }, 0);
      var open = bal; bal = bal + inflow - outflow;
      months.push({ opening: open, inflow: inflow, outflow: outflow, net: inflow - outflow, closing: bal });
    }

    // Annual table (years 1-3)
    var annual = [];
    var abal = opening;
    years.forEach(function (yf) {
      var totals = {}; IN_ROWS.concat(OUT_ROWS).forEach(function (k) { totals[k] = sum(yf.rows[k]); });
      var inflow = IN_ROWS.reduce(function (t, k) { return t + totals[k]; }, 0);
      var outflow = OUT_ROWS.reduce(function (t, k) { return t + totals[k]; }, 0);
      var open = abal; abal = abal + inflow - outflow;
      annual.push({ totals: totals, opening: open, inflow: inflow, outflow: outflow, net: inflow - outflow, closing: abal, unitsSold: sum(yf.unitsSold) });
    });

    var low = months.reduce(function (a, x, i) { return x.closing < a.v ? { v: x.closing, m: i + 1 } : a; }, { v: Infinity, m: 0 });
    var firstPositive = null;
    for (var i = 1; i < 12; i++) { if (months[i].net > 0) { firstPositive = i + 1; break; } }

    return {
      years: years, months: months, annual: annual, incomeMonthly: isYears[0], incomeAnnual: isAnnual,
      summary: {
        lowPoint: low.v, lowMonth: low.m, y1End: annual[0].closing, y2End: annual[1].closing, y3End: annual[2].closing,
        y1Costs: annual[0].outflow, y1Revenue: annual[0].inflow, firstPositiveNetMonth: firstPositive,
        unitsSoldY1: annual[0].unitsSold, printedY1: num(s.print.units)
      }
    };
  }

  // Built-in presets. Every number is from the team workbook / BP (see learning doc for sources).
  function bpFinal() {
    return {
      id: "bp-final", name: "BP final (SAS)", builtIn: true,
      note: "Team decisions of 1 Dec 2026: SAS, 517 pre-orders inside 920 games, Ulule fee in, VAT on printing out.",
      openingCash: 0, taxRate: 0, // BP has no corporate tax line; set 15 for the French reduced rate
      product: { price: 14.99 },
      print: { enabled: true, units: 920, unitCost: 6.45, month: 1, reprintUnits: 920 },
      presale: { enabled: true, preorders: 517, feePct: 8, month: 1, feeRow: "misc" },
      channels: [
        { id: "web", name: "Website (Stripe)", enabled: true, unitsPerMonth: 20, feePct: 1.5, feeFixed: 0.25, fulfilPerUnit: 4.71, subscription: 0, monthly: [] },
        { id: "amz", name: "Amazon (FBA)", enabled: true, unitsPerMonth: 20, feePct: 15, feeFixed: 0.99, fulfilPerUnit: 4.71, subscription: 0, monthly: [] },
        { id: "fnac", name: "Fnac marketplace", enabled: true, unitsPerMonth: 20, feePct: 12, feeFixed: 0, fulfilPerUnit: 4.71, subscription: 49.99, monthly: [] }
      ],
      events: [
        { id: "xmas", name: "Christmas markets", enabled: true, month: 9, units: 200, cost: 1937.02, costRow: "marketing", repeatYearly: true }
      ],
      items: [
        { id: "flyers", name: "Flyers (A6, 6,000)", enabled: true, row: "marketing", amount: 62.98, month: 1, recurrence: "yearly" },
        { id: "inpi", name: "INPI trademark", enabled: true, row: "misc", amount: 190, month: 1, recurrence: "once" },
        { id: "en71", name: "EN71 safety test", enabled: true, row: "misc", amount: 684, month: 1, recurrence: "once" },
        { id: "sas", name: "SAS set-up", enabled: true, row: "misc", amount: 291.96, month: 1, recurrence: "once" }
      ]
    };
  }
  function ludufactur5() {
    var s = bpFinal(); s.id = "ludu-5"; s.name = "Ludufactur EUR 5";
    s.note = "BP final, but printing at Ludufactur: EUR 5.00 per game (BP 7.2, W. Kosch, oral estimate).";
    s.print.unitCost = 5; return s;
  }
  function ludufactur3() {
    var s = bpFinal(); s.id = "ludu-3"; s.name = "Ludufactur EUR 3 (1,000 games)";
    s.note = "BP final, but printing 1,000 games at EUR 3.00 at Ludufactur (BP 7.2, W. Kosch, oral estimate). Sales stay 920.";
    s.print.unitCost = 3; s.print.units = 1000; s.print.reprintUnits = 1000; return s;
  }

  var api = {
    compute: compute, presets: [bpFinal(), ludufactur5(), ludufactur3()], r2: r2,
    OUT_ROWS: OUT_ROWS, IN_ROWS: IN_ROWS, CATEGORY_LABELS: CATEGORY_LABELS
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CFEngine = api;
})(typeof window !== "undefined" ? window : this);
