/* cashflow.exe v2 — UI for any MG11 team (engine: js/cf-engine.js, texts: js/cashflow-i18n.js).
 * State lives in this browser (localStorage). Export fills the MG11 course template with ExcelJS.
 */
(function () {
  "use strict";
  var E = window.CFEngine, I = window.CFI18N, L = I.L;
  var KEY = "cc-cashflow-v2", KEY_V1 = "cc-cashflow-v1";
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var uid = function (p) { return p + "-" + Math.random().toString(36).slice(2, 8); };
  var M12 = [], M36 = [];
  for (var i = 1; i <= 36; i++) { M36.push([String(i), "M" + i]); if (i <= 12) M12.push([String(i), "M" + i]); }
  var YEARS = [["1", "Y1"], ["2", "Y2"], ["3", "Y3"]];
  var COST_OPTS = Object.keys(E.COST_ROWS).map(function (k) { return [k, E.COST_ROWS[k].label]; });
  var ITEM_OPTS = COST_OPTS.concat([["loan", "(in) Loan Proceeds"], ["capital", "(in) Owner's Capital Injection"], ["otherIncome", "(in) Other Income"]]);

  // ---------- module specs: every editable thing on the page is described here ----------
  // f(key, label, type, opts). Types: n = number, t = text, s = select, c = checkbox, e = number that may stay empty.
  function f(key, label, type, opts) { return { key: key, label: label, type: type, opts: opts || {} }; }
  function productOpts() { var p = state.current.products || []; return p.length ? p.map(function (x) { return [x.id, x.name]; }) : [["", "(add a product first)"]]; }
  var GROWTH = [f("g2", "Y2 growth (%)", "n"), f("g3", "Y3 growth (%)", "n")];
  var GROWTH_OVR = GROWTH.concat([f("y2", "Y2 per month (empty = growth)", "e"), f("y3", "Y3 per month (empty = growth)", "e")]);
  var SPECS = [
    { key: "products", title: "[products]", kind: "product", help: "What you sell. Price is what the customer pays.",
      make: function () { return { name: L("Product") + " " + (state.current.products.length + 1), price: 0, unitCost: 0 }; },
      fields: [f("price", "price per unit (€)", "n"), f("unitCost", "cost per unit (€)", "n")] },
    { key: "channels", title: "[sales channels]", kind: "channel", help: "Where each product is sold, how many per month and what the platform takes.",
      make: function () { return { name: L("New channel"), productId: (state.current.products[0] || {}).id, unitsPerMonth: 0, feePct: 0, feeFixed: 0, fulfilPerUnit: 0, subscription: 0, creditMonths: 0, startMonth: 1, monthly: [], g2: 0, g3: 0 }; },
      fields: [f("productId", "product", "s", { options: productOpts }), f("unitsPerMonth", "units / month", "n", { rerender: true }), f("price", "price (empty = product price)", "e"),
        f("feePct", "fee (% of price)", "n"), f("feeFixed", "fee (€ per unit)", "n"), f("fulfilPerUnit", "shipping / fulfilment (€ per unit)", "n"),
        f("subscription", "platform subscription (€ / month)", "n"), f("creditMonths", "customers pay after (months)", "n"), f("startMonth", "starts in month (1–36)", "n")].concat(GROWTH_OVR) },
    { key: "events", title: "[sales events]", kind: "event", help: "One-month sales such as markets or fairs.",
      make: function () { return { name: L("New event"), productId: (state.current.products[0] || {}).id, month: 6, units: 0, cost: 0, costRow: "marketing", repeatYearly: true, g2: 0, g3: 0 }; },
      fields: [f("productId", "product", "s", { options: productOpts }), f("month", "month", "s", { options: M12, numeric: true }), f("units", "units sold", "n"),
        f("price", "price (empty = product price)", "e"), f("cost", "event costs (€)", "n"), f("costRow", "cost row", "s", { options: COST_OPTS }), f("repeatYearly", "repeat in Y2 + Y3", "c")].concat(GROWTH) },
    { key: "batches", title: "[stock purchases]", kind: "batch", help: "Production or print runs: paid when ordered.",
      make: function () { return { name: L("New batch"), productId: (state.current.products[0] || {}).id, units: 0, month: 1, year: 1, repeat: "once", g2: 0, g3: 0 }; },
      fields: [f("productId", "product", "s", { options: productOpts }), f("units", "units", "n"), f("unitCost", "cost per unit (empty = product cost)", "e"),
        f("repeat", "repeats", "s", { options: [["once", "once"], ["yearly", "every year"]] }), f("year", "year (if once)", "s", { options: YEARS, numeric: true }),
        f("month", "month", "s", { options: M12, numeric: true })].concat(GROWTH_OVR.map(function (g) { return g.key.charAt(0) === "y" ? f(g.key, g.key.toUpperCase() + " units (empty = growth)", "e") : g; })) },
    { key: "services", title: "[services + custom revenue]", kind: "revenue line", help: "Anything you sell by the hour, client, ticket, class… Name the unit yourself.",
      make: function () { return { name: L("New revenue line"), kind: "service", unitName: "hours", unitsPerMonth: 0, rate: 0, costPerUnit: 0, costRow: "directLabour", creditMonths: 0, startMonth: 1, monthly: [], g2: 0, g3: 0 }; },
      fields: [f("kind", "type", "s", { options: [["service", "service income"], ["product", "product sales"]] }), f("unitName", "unit (hours, clients…)", "t"),
        f("unitsPerMonth", "units / month", "n", { rerender: true }), f("rate", "price per unit (€)", "n"), f("costPerUnit", "variable cost per unit (€)", "n"),
        f("costRow", "cost row", "s", { options: COST_OPTS }), f("creditMonths", "customers pay after (months)", "n"), f("startMonth", "starts in month (1–36)", "n"), f("endMonth", "ends in month (empty = never)", "e")].concat(GROWTH_OVR) },
    { key: "subscriptions", title: "[subscriptions]", kind: "subscription", help: "Subscribers each month = last month × (1 − churn) + new subscribers.",
      make: function () { return { name: L("New subscription"), startSubscribers: 0, newPerMonth: 0, churnPct: 0, fee: 0, costPerSubscriber: 0, costRow: "misc", creditMonths: 0, startMonth: 1, g2: 0, g3: 0 }; },
      fields: [f("startSubscribers", "subscribers at start", "n"), f("newPerMonth", "new subscribers / month", "n"), f("churnPct", "churn (% leaving / month)", "n"),
        f("fee", "fee (€ / month)", "n"), f("costPerSubscriber", "cost per subscriber (€ / month)", "n"), f("costRow", "cost row", "s", { options: COST_OPTS }),
        f("creditMonths", "customers pay after (months)", "n"), f("startMonth", "starts in month (1–36)", "n")].concat(GROWTH_OVR) },
    { key: "staff", title: "[staff]", kind: "staff", help: "Gross pay × people × (1 + employer charges). Unpaid founders: leave at 0.",
      make: function () { return { name: L("New role"), monthlyGross: 0, count: 1, employerPct: 0, startMonth: 1, raisePct: 0 }; },
      fields: [f("monthlyGross", "gross pay (€ / month)", "n"), f("count", "people", "n"), f("employerPct", "employer charges (%)", "n"),
        f("startMonth", "starts in month (1–36)", "n"), f("endMonth", "ends in month (empty = never)", "e"), f("raisePct", "yearly raise (%)", "n")] },
    { key: "fixed", title: "[fixed monthly costs]", kind: "fixed cost", help: "Rent, insurance, software, phone… paid every month.",
      make: function () { return { name: L("New fixed cost"), row: "rent", amount: 0, startMonth: 1, vatable: true, g2: 0, g3: 0 }; },
      fields: [f("row", "template row", "s", { options: COST_OPTS }), f("amount", "amount (€ / month)", "n"), f("startMonth", "starts in month (1–36)", "n"),
        f("endMonth", "ends in month (empty = never)", "e"), f("vatable", "includes VAT", "c")].concat(GROWTH_OVR) },
    { key: "items", title: "[one-off + other items]", kind: "item", help: "Anything else: once, every year or every month. Rows marked (in) are money coming in.",
      make: function () { return { name: L("New item"), row: "misc", amount: 0, recurrence: "once", year: 1, month: 1, vatable: false, g2: 0, g3: 0 }; },
      fields: [f("row", "template row", "s", { options: ITEM_OPTS }), f("amount", "amount (€)", "n"),
        f("recurrence", "repeats", "s", { options: [["once", "once"], ["yearly", "every year"], ["monthly", "every month"]] }),
        f("year", "year (if once)", "s", { options: YEARS, numeric: true }), f("month", "month", "s", { options: M12, numeric: true }), f("vatable", "includes VAT", "c")].concat(GROWTH) },
    { key: "financing", title: "[financing]", kind: "funding", help: "Loans are paid back monthly (interest + capital). Equity, grants and crowdfunding donations are money in.",
      make: function () { return { name: L("New funding"), type: "loan", amount: 0, month: 1, ratePct: 0, termMonths: 24, graceMonths: 0 }; },
      fields: [f("type", "type", "s", { options: [["loan", "loan"], ["equity", "equity / founders"], ["grant", "grant"], ["crowd", "crowdfunding (donations)"]] }),
        f("amount", "amount (€)", "n"), f("month", "received in month (1–36)", "n"), f("ratePct", "loan interest (% / year)", "n"),
        f("termMonths", "loan length (months)", "n"), f("graceMonths", "months before repaying", "n")] }
  ];
  var MODULE_NAMES = {
    products: "products", channels: "sales channels", events: "sales events", batches: "stock purchases", presale: "pre-sale fee",
    services: "services + custom revenue", subscriptions: "subscriptions", staff: "staff", fixed: "fixed monthly costs", items: "one-off + other items",
    financing: "financing", monthly: "monthly units", tax: "taxes + settings"
  };

  // ---------- state ----------
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.current) return s;
      var v1 = JSON.parse(localStorage.getItem(KEY_V1));
      if (v1 && v1.current) return { userPresets: (v1.userPresets || []).map(E.migrate), activeId: null, current: E.migrate(v1.current), dirty: true, migrated: true };
    } catch (e) { /* storage blocked */ }
    return null;
  }
  var state = loadState();
  var firstVisit = !state;
  if (!state) state = { userPresets: [], activeId: null, current: E.blank({}), dirty: false };
  var saveTimer;
  function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* in memory only */ } }, 200); }
  function allPresets() { return E.examples.concat(state.userPresets); }
  function findPreset(id) { return allPresets().filter(function (p) { return p.id === id; })[0]; }
  function S() { return state.current; }

  // ---------- formatting + messages ----------
  function eur(x) { var v = E.r2(x || 0); var s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return (v < 0 ? "-€" : "€") + s; }
  function status(msg, err) { var el = $("#status"); el.innerHTML = ""; var sp = document.createElement("span"); if (err) sp.className = "err"; sp.textContent = (err ? L("ERROR: ") : ">> ") + msg; el.appendChild(sp); log((err ? L("ERROR: ") : "") + msg); }
  function log(msg) { var el = $("#cli-log"); el.textContent += msg + "\n"; el.scrollTop = el.scrollHeight; }
  function th(t) { var e = document.createElement("th"); e.textContent = t; return e; }
  function yl(y) { return I.lang === "fr" ? "A" + y : I.lang === "zh" ? "第" + y + "年" : "Y" + y; }

  // ---------- generic field ----------
  function field(container, obj, spec) {
    var id = "f-" + Math.random().toString(36).slice(2, 9), o = spec.opts, type = spec.type, key = spec.key;
    var lab = document.createElement("label"); lab.htmlFor = id; lab.textContent = L(spec.label);
    var input;
    if (type === "s") {
      input = document.createElement("select");
      var opts = typeof o.options === "function" ? o.options() : o.options;
      opts.forEach(function (op) { var e = document.createElement("option"); e.value = op[0]; e.textContent = op[1].charAt(0) === "M" && /^M\d+$/.test(op[1]) ? op[1] : (key === "productId" ? op[1] : L(op[1])); input.appendChild(e); });
      input.value = obj[key] === undefined || obj[key] === null ? opts[0][0] : String(obj[key]);
    } else if (type === "c") { input = document.createElement("input"); input.type = "checkbox"; input.checked = obj[key] !== false; }
    else {
      input = document.createElement("input"); input.type = type === "t" ? "text" : "number";
      if (type !== "t") { input.step = "any"; input.inputMode = "decimal"; }
      input.value = obj[key] === undefined || obj[key] === null ? "" : obj[key];
      if (o.placeholder) input.placeholder = o.placeholder;
    }
    input.id = id;
    input.addEventListener(type === "c" || type === "s" ? "change" : "input", function () {
      var v;
      if (type === "c") v = input.checked; else if (type === "t") v = input.value;
      else if (type === "s") v = o.numeric ? Number(input.value) : input.value;
      else if (type === "e") v = input.value === "" ? "" : Number(input.value);
      else v = input.value === "" ? 0 : Number(input.value);
      obj[key] = v; changed(o.rerender);
    });
    container.appendChild(lab); container.appendChild(input);
  }

  // ---------- render parameters ----------
  function renderParams() {
    var s = S(), root = $("#modules"); root.innerHTML = "";
    var open = renderParams.open || (renderParams.open = {});
    function section(key, title, body) {
      var d = document.createElement("details"); d.className = "mod"; d.open = !!open[key];
      d.addEventListener("toggle", function () { open[key] = d.open; });
      var sm = document.createElement("summary"); sm.textContent = L(title); d.appendChild(sm); body(d); root.appendChild(d);
    }
    // company + modules on/off
    section("company", "[company + modules]", function (d) {
      var box = document.createElement("div"); box.className = "fields";
      field(box, s.meta, f("company", "company / project name", "t"));
      field(box, s.meta, f("team", "seminar group + team (file name, e.g. BS2 T4)", "t"));
      d.appendChild(box);
      var p = document.createElement("p"); p.className = "note"; p.textContent = L("Tick the parts of your business. Unticked parts are not counted."); d.appendChild(p);
      var g = document.createElement("div"); g.className = "modgrid";
      E.ALL_MODULES.forEach(function (k) {
        var l = document.createElement("label"); var c = document.createElement("input"); c.type = "checkbox"; c.checked = !!s.modules[k];
        c.addEventListener("change", function () { s.modules[k] = c.checked; if (c.checked) open[k] = true; changed(true); });
        l.appendChild(c); l.appendChild(document.createTextNode(" " + L(MODULE_NAMES[k]))); g.appendChild(l);
      });
      d.appendChild(g);
    });
    SPECS.forEach(function (spec) {
      if (!s.modules[spec.key]) return;
      section(spec.key, spec.title, function (d) {
        var hp = document.createElement("p"); hp.className = "note"; hp.textContent = L(spec.help); d.appendChild(hp);
        var list = s[spec.key];
        list.forEach(function (obj, i) {
          var card = document.createElement("div"); card.className = "card" + (obj.enabled === false ? " off" : "");
          var head = document.createElement("div"); head.className = "card-head";
          var en = document.createElement("input"); en.type = "checkbox"; en.checked = obj.enabled !== false; en.title = L("on / off"); en.setAttribute("aria-label", L("on / off") + " " + obj.name);
          en.addEventListener("change", function () { obj.enabled = en.checked; card.classList.toggle("off", !en.checked); changed(); });
          var nm = document.createElement("input"); nm.type = "text"; nm.value = obj.name; nm.setAttribute("aria-label", L(spec.kind) + " " + L("name"));
          nm.addEventListener("change", function () { obj.name = nm.value; changed(spec.key === "products" || spec.key === "channels" || spec.key === "services"); });
          var dup = document.createElement("button"); dup.className = "x dup"; dup.textContent = "⧉"; dup.title = L("duplicate"); dup.setAttribute("aria-label", L("duplicate") + " " + obj.name);
          dup.addEventListener("click", function () { var c = clone(obj); c.id = uid(spec.key); c.name = obj.name + " 2"; list.splice(i + 1, 0, c); changed(true); });
          var x = document.createElement("button"); x.className = "x"; x.textContent = "x"; x.title = L("remove"); x.setAttribute("aria-label", L("remove") + " " + obj.name);
          x.addEventListener("click", function () { list.splice(i, 1); changed(true); });
          head.appendChild(en); head.appendChild(nm); head.appendChild(dup); head.appendChild(x);
          var box = document.createElement("div"); box.className = "fields";
          spec.fields.forEach(function (fs) { field(box, obj, fs); });
          card.appendChild(head); card.appendChild(box); d.appendChild(card);
        });
        var b = document.createElement("div"); b.className = "btns";
        var add = document.createElement("button"); add.textContent = L("+ ADD") + " " + L(spec.kind).toUpperCase();
        add.addEventListener("click", function () { var o = spec.make(); o.id = uid(spec.key); o.enabled = true; list.push(o); open[spec.key] = true; changed(true); });
        b.appendChild(add); d.appendChild(b);
      });
    });
    if (s.modules.presale) section("presale", "[pre-sale fee]", function (d) {
      var hp = document.createElement("p"); hp.className = "note"; hp.textContent = L("Pre-orders are part of your normal sales. Only the platform fee (e.g. Ulule 8%) is added as a cost."); d.appendChild(hp);
      var box = document.createElement("div"); box.className = "fields";
      [f("enabled", "count the fee", "c"), f("productId", "product", "s", { options: productOpts }), f("preorders", "pre-orders (units)", "n"),
       f("feePct", "platform fee (%)", "n"), f("month", "fee paid in month (1–36)", "n"), f("feeRow", "template row", "s", { options: COST_OPTS })].forEach(function (fs) { field(box, s.presale, fs); });
      d.appendChild(box);
    });
    if (s.modules.monthly) section("monthly", "[monthly units · Y1]", function (d) {
      var hp = document.createElement("p"); hp.className = "note"; hp.textContent = L("Empty cell = the line's units/month. Seasonality here also applies to Y2 and Y3 growth."); d.appendChild(hp);
      var sc = document.createElement("div"); sc.className = "scroll"; var t = document.createElement("table"); t.className = "tbl";
      var hr = document.createElement("tr"); hr.appendChild(th(L("line"))); for (var m = 1; m <= 12; m++) hr.appendChild(th("M" + m)); t.appendChild(hr);
      [].concat(s.modules.channels ? s.channels : [], s.modules.services ? s.services : []).forEach(function (ln) {
        if (!ln.monthly) ln.monthly = [];
        var tr = document.createElement("tr"); var td0 = document.createElement("td"); td0.textContent = ln.name; tr.appendChild(td0);
        for (var mm = 1; mm <= 12; mm++) (function (mm) {
          var td = document.createElement("td"), inp = document.createElement("input"); inp.type = "number"; inp.step = "any";
          var v = ln.monthly[mm - 1]; inp.value = v === undefined || v === null ? "" : v; inp.placeholder = ln.unitsPerMonth; inp.setAttribute("aria-label", ln.name + " M" + mm);
          inp.addEventListener("input", function () { ln.monthly[mm - 1] = inp.value === "" ? "" : Number(inp.value); changed(); });
          td.appendChild(inp); tr.appendChild(td);
        })(mm);
        t.appendChild(tr);
      });
      sc.appendChild(t); d.appendChild(sc);
    });
    if (s.modules.tax) section("tax", "[taxes + settings]", function (d) {
      var box = document.createElement("div"); box.className = "fields";
      [f("openingCash", "cash at start (€)", "n"), f("vatRate", "VAT rate (%) · 0 = not charged", "n"), f("socialPct", "micro-entrepreneur levy (% of revenue)", "n"),
       f("taxRate", "corporate tax on profit (%)", "n")].forEach(function (fs) { field(box, s.settings, fs); });
      d.appendChild(box);
      var p = document.createElement("p"); p.className = "note"; p.textContent = L("With VAT, enter prices and costs including VAT; the net VAT is paid the next month."); d.appendChild(p);
    });
    renderPresetSelect();
  }

  function renderPresetSelect() {
    var sel = $("#preset-select"); sel.innerHTML = "";
    var none = document.createElement("option"); none.value = ""; none.textContent = L("(current, not saved)"); sel.appendChild(none);
    allPresets().forEach(function (p) { var o = document.createElement("option"); o.value = p.id; o.textContent = (p.builtIn ? L("[example] ") : L("[mine] ")) + p.name; sel.appendChild(o); });
    sel.value = state.activeId || "";
    var p = findPreset(state.activeId);
    $("#preset-note").textContent = p ? p.name + (state.dirty ? L(" (edited, not saved)") : "") + (p.note ? " — " + p.note : "") : (S().meta.company || L("custom"));
  }

  // ---------- output ----------
  var result;
  function computable() {
    var s = clone(S());
    ["products", "channels", "events", "batches", "services", "subscriptions", "staff", "fixed", "items", "financing"].forEach(function (k) { if (!s.modules[k]) s[k] = []; });
    if (!s.modules.presale) s.presale.enabled = false;
    if (!s.modules.monthly) [].concat(s.channels, s.services).forEach(function (l) { l.monthly = []; });
    if (!s.modules.tax) s.settings = { openingCash: s.settings.openingCash, taxRate: 0, vatRate: 0, socialPct: 0 };
    return s;
  }
  function renderOutput() {
    result = E.compute(computable());
    var s = result.summary, k = [
      [L("lowest cash"), s.lowPoint, L("month") + " " + s.lowMonth],
      [L("end of year 1"), s.y1End, L("cash")], [L("end of year 2"), s.y2End, L("cash")], [L("end of year 3"), s.y3End, L("cash")],
      [L("year 1 costs"), s.y1Costs, L("total cash out")],
      [L("cash back above 0"), null, s.cashPositiveMonth ? L("month") + " " + s.cashPositiveMonth : L("not within 36 months")]
    ];
    var box = $("#o-summary"); box.innerHTML = "";
    k.forEach(function (row, idx) {
      var d = document.createElement("div"); d.className = "kpi";
      var b = document.createElement("b");
      b.textContent = row[1] === null ? (s.cashPositiveMonth ? "M" + s.cashPositiveMonth : "—") : eur(row[1]);
      if (row[1] !== null && row[1] < 0) b.className = "neg";
      var sp = document.createElement("span"); sp.textContent = row[0] + " · " + row[2];
      d.appendChild(b); d.appendChild(sp); box.appendChild(d);
    });
    if (s.hasStock && s.unitsSoldY1 > s.printedY1 + 0.5) status(L("Warning: you sell ") + Math.round(s.unitsSoldY1) + L(" units in year 1 but buy only ") + Math.round(s.printedY1) + ".", true);

    var vals = result.months.slice(0, 12).map(function (m) { return m.closing; });
    var max = Math.max.apply(null, vals.map(Math.abs).concat([1]));
    var w = Math.max(8, Math.min(40, Math.floor(($("#o-chart").clientWidth || 600) / 8.5) - 16));
    $("#o-chart").innerHTML = vals.map(function (v, i) {
      var n = Math.round(Math.abs(v) / max * w), bar = new Array(n + 1).join(v < 0 ? "▒" : "█");
      return '<span class="' + (v < 0 ? "neg" : "") + '">' + ("M" + (i + 1) + "  ").slice(0, 4) + "│" + bar + " " + eur(v) + "</span>";
    }).join("\n");

    renderCash($("#o-monthly"), result.rowsY1, result.months.slice(0, 12), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return "M" + m; }), true);
    var rows = {}; E.IN_ROWS.concat(E.OUT_ROWS).forEach(function (q) { rows[q] = result.annual.map(function (a) { return a.totals[q]; }); });
    renderCash($("#o-annual"), rows, result.annual, [yl(1), yl(2), yl(3)], false);
    renderIncome();
  }
  var CF_LAYOUT = [
    ["sec", "Cash Inflows"], ["sales", "- Cash Sales"], ["credit", "- Receipts from Credit Customers"], ["loan", "- Loan Proceeds"],
    ["capital", "- Owner's Capital Injection"], ["otherIncome", "- Other Income"], ["totIn", "Total Cash Inflows (A)"],
    ["sec", "Cash Outflows"], ["inventory", "- Purchase of Inventory / Materials"], ["rent", "- Rent"], ["salaries", "- Salaries & Wages"],
    ["marketing", "- Marketing & Advertising"], ["utilities", "- Utilities"], ["loanRepay", "- Loan Repayments"],
    ["equipment", "- Equipment Purchases"], ["misc", "- Miscellaneous Expenses"], ["totOut", "Total Cash Outflows (B)"],
    ["net", "Net Cash Flow (A – B)"], ["close", "Closing Cash Balance"]
  ];
  function cell(tr, v, isNum) { var td = document.createElement("td"); if (isNum) { td.textContent = eur(v); if (E.r2(v) < 0) td.className = "neg"; } else td.textContent = v; tr.appendChild(td); }
  function renderCash(t, rows, periods, labels, withTotal) {
    t.innerHTML = "";
    var hr = document.createElement("tr"); hr.appendChild(th(L("Cash Flow Items (€)"))); labels.forEach(function (l) { hr.appendChild(th(l)); });
    if (withTotal) hr.appendChild(th(L("Year 1 Total"))); t.appendChild(hr);
    var op = document.createElement("tr"); cell(op, L("Opening Cash Balance")); periods.forEach(function (p) { cell(op, p.opening, true); }); if (withTotal) cell(op, periods[0].opening, true); t.appendChild(op);
    CF_LAYOUT.forEach(function (Lb) {
      var tr = document.createElement("tr"); cell(tr, L(Lb[1]));
      if (Lb[0] === "sec") { tr.className = "sec"; periods.forEach(function () { cell(tr, ""); }); if (withTotal) cell(tr, ""); t.appendChild(tr); return; }
      var vals = periods.map(function (p, i) { return Lb[0] === "totIn" ? p.inflow : Lb[0] === "totOut" ? p.outflow : Lb[0] === "net" ? p.net : Lb[0] === "close" ? p.closing : rows[Lb[0]][i]; });
      if (["totIn", "totOut", "net", "close"].indexOf(Lb[0]) >= 0) tr.className = "tot";
      vals.forEach(function (v) { cell(tr, v, true); });
      if (withTotal) cell(tr, Lb[0] === "close" ? periods[periods.length - 1].closing : vals.reduce(function (a, b) { return a + b; }, 0), true);
      t.appendChild(tr);
    });
  }
  var IS_LAYOUT = [
    ["sec", "Revenue"], ["productSales", "- Product Sales"], ["serviceIncome", "- Service Income"], ["=rev", "Total Revenue"],
    ["sec", "Cost of Goods Sold (COGS)"], ["rawMaterials", "- Raw Materials"], ["directLabour", "- Direct Labour"], ["=cogs", "Total COGS"],
    ["=gross", "Gross Profit (Revenue – COGS)"], ["sec", "Operating Expenses"], ["rent", "- Rent"], ["salaries", "- Salaries & Wages"],
    ["marketing", "- Marketing & Advertising"], ["utilities", "- Utilities"], ["insurance", "- Insurance"], ["=opex", "Total Operating Expenses"],
    ["=op", "Operating Profit"], ["other", "Other Income / Expenses"], ["=pbt", "Net Profit Before Tax"], ["tax", "Tax (if applicable)"], ["=np", "Net Profit After Tax"]
  ];
  function isVal(o, k) {
    var rev = o.productSales + o.serviceIncome, cogs = o.rawMaterials + o.directLabour, gross = rev - cogs;
    var opex = o.rent + o.salaries + o.marketing + o.utilities + o.insurance, op = gross - opex, pbt = op + o.other, tax = o.tax || 0;
    var m = { "=rev": rev, "=cogs": cogs, "=gross": gross, "=opex": opex, "=op": op, "=pbt": pbt, "=np": pbt - tax, tax: tax };
    return m[k] !== undefined ? m[k] : o[k];
  }
  function renderIncome() {
    var t = $("#o-income"); t.innerHTML = "";
    var hr = document.createElement("tr"); hr.appendChild(th(L("Income Statement Items (€)"))); [1, 2, 3].forEach(function (y) { hr.appendChild(th(yl(y))); }); t.appendChild(hr);
    IS_LAYOUT.forEach(function (Lb) {
      var tr = document.createElement("tr"); cell(tr, L(Lb[1]));
      if (Lb[0] === "sec") { tr.className = "sec"; [0, 1, 2].forEach(function () { cell(tr, ""); }); t.appendChild(tr); return; }
      if (Lb[0].charAt(0) === "=") tr.className = "tot";
      result.incomeAnnual.forEach(function (o) { cell(tr, isVal(o, Lb[0]), true); });
      t.appendChild(tr);
    });
  }

  function changed(rerender) { state.dirty = true; persist(); if (rerender) renderParams(); else renderPresetSelect(); renderOutput(); }

  // ---------- presets ----------
  function loadPreset(id) {
    var p = findPreset(id); if (!p) return status(L("no preset ") + id, true);
    state.current = clone(p); state.current.builtIn = false; state.activeId = p.id; state.dirty = false; persist(); renderParams(); renderOutput();
    status(L("loaded: ") + p.name);
  }
  function saveAs(name) {
    name = (name || "").trim(); if (!name) return status(L("type a name first (field 'name' or: save <name>)"), true);
    var p = clone(S()); p.id = uid("my"); p.name = name; p.builtIn = false; p.note = L("Saved ") + new Date().toISOString().slice(0, 10);
    state.userPresets.push(p); state.activeId = p.id; state.current = clone(p); state.dirty = false; persist(); renderParams(); renderOutput(); status(L("saved: ") + name);
  }
  function save() {
    var p = findPreset(state.activeId);
    if (!p || p.builtIn) return saveAs($("#preset-name").value || S().meta.company || (p ? p.name + " (copy)" : ""));
    var n = clone(S()); n.id = p.id; n.name = p.name; n.builtIn = false; n.note = L("Saved ") + new Date().toISOString().slice(0, 10);
    state.userPresets[state.userPresets.indexOf(p)] = n; state.dirty = false; persist(); renderPresetSelect(); status(L("saved: ") + n.name);
  }
  function rename(name) {
    var p = findPreset(state.activeId); name = (name || "").trim();
    if (!p || p.builtIn) return status(L("examples cannot be renamed — use SAVE AS"), true);
    if (!name) return status(L("type the new name in the 'name' field"), true);
    p.name = name; S().name = name; persist(); renderPresetSelect(); status(L("renamed to ") + name);
  }
  function del() {
    var p = findPreset(state.activeId);
    if (!p || p.builtIn) return status(L("examples cannot be deleted"), true);
    state.userPresets = state.userPresets.filter(function (x) { return x.id !== p.id; });
    state.activeId = null; state.dirty = true; persist(); renderPresetSelect(); status(L("deleted: ") + p.name + L(" (current numbers kept on screen)"));
  }

  // look picker: two preview tiles (hacker / Climate Crew); used by the wizard and the welcome-back box
  function lookPicker(q, lk) {
    q.textContent = L("Pick a look (you can switch any time, top right)");
    lk.setAttribute("aria-label", L("Pick a look (you can switch any time, top right)"));
    var cur = document.documentElement.getAttribute("data-theme") === "crew" ? "crew" : "hacker";
    [["hacker", "Hacker terminal", '<span class="lp-bar">C:\\cashflow&gt;_</span><span class="lp-t">CASHFLOW.EXE</span><span class="lp-row"><i style="width:80%"></i></span><span class="lp-row"><i style="width:55%"></i></span><span class="lp-row"><i style="width:68%"></i></span>'],
     ["crew", "Climate Crew colours", '<span class="lp-t">Cash-flow</span><span class="lp-pill">EXPORT .xlsx</span><span class="lp-kpis"><i></i><i></i><i></i></span>']].forEach(function (o) {
      var b = document.createElement("button"); b.type = "button"; b.className = "look look-" + o[0]; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(o[0] === cur));
      b.innerHTML = '<span class="lp" aria-hidden="true">' + o[2] + '</span><span class="lp-name"></span>';
      b.querySelector(".lp-name").textContent = L(o[1]);
      b.addEventListener("click", function (ev) {
        lk.querySelectorAll(".look").forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); });
        var c = pressPoint(ev, b); setTheme(o[0], c[0], c[1]);
      });
      lk.appendChild(b);
    });
  }

  // returning visitor: a small box with the look picker and "continue"
  function welcome() {
    var ov = $("#wizard"); ov.innerHTML = ""; ov.classList.remove("hidden");
    var p = document.createElement("div"); p.className = "wiz wiz-small";
    p.innerHTML = '<h2></h2><p class="wiz-q wiz-look-q"></p><div class="looks" role="radiogroup"></div><div class="btns"></div>';
    p.querySelector("h2").textContent = L("> WELCOME BACK");
    lookPicker(p.querySelector(".wiz-look-q"), p.querySelector(".looks"));
    var bt = p.querySelector(".btns"), close = function () { ov.classList.add("hidden"); document.removeEventListener("keydown", esc); };
    var esc = function (e) { if (e.key === "Escape") close(); };
    var go = document.createElement("button"); go.className = "hot"; go.textContent = L("> CONTINUE") + (S().name || S().meta.company ? ": " + (S().name || S().meta.company) : "");
    go.addEventListener("click", close);
    var nw = document.createElement("button"); nw.textContent = L("+ NEW PLAN (wizard)"); nw.addEventListener("click", function () { document.removeEventListener("keydown", esc); wizard(); });
    bt.appendChild(go); bt.appendChild(nw); ov.appendChild(p);
    document.addEventListener("keydown", esc);
    welcome.open = true;
    setTimeout(function () { var i = p.querySelector('.look[aria-checked="true"]'); if (i) i.focus(); }, 50);
  }

  // ---------- wizard (first visit, or NEW) ----------
  var WIZ = [
    ["goods", "Physical products (stock, sales channels)", ["products", "channels", "batches", "monthly"]],
    ["events", "Sales events, markets, fairs", ["events"]],
    ["presale", "Pre-sale / crowdfunding pre-orders", ["presale"]],
    ["services", "Services or my own revenue type (hours, clients, tickets…)", ["services", "monthly"]],
    ["subs", "Subscriptions", ["subscriptions"]],
    ["staff", "Staff", ["staff"]],
    ["fixed", "Rent and other monthly costs", ["fixed"]],
    ["fin", "Loans, investors, grants", ["financing"]]
  ];
  function wizard() {
    var ov = $("#wizard"); ov.innerHTML = ""; ov.classList.remove("hidden");
    var p = document.createElement("div"); p.className = "wiz";
    welcome.open = false;
    p.innerHTML = '<h2></h2><p class="note"></p><p class="wiz-q wiz-look-q"></p><div class="looks" role="radiogroup"></div><div class="fields"></div><p class="wiz-q"></p><div class="modgrid"></div><div class="btns"></div>';
    p.querySelector("h2").textContent = L("> NEW CASH-FLOW PLAN");
    p.querySelector(".note").textContent = L("Works for any business. Everything can be changed later.");
    lookPicker(p.querySelector(".wiz-look-q"), p.querySelector(".looks"));
    var meta = { company: "", team: "" }, fb = p.querySelector(".fields");
    field(fb, meta, f("company", "company / project name", "t")); field(fb, meta, f("team", "seminar group + team (file name, e.g. BS2 T4)", "t"));
    p.querySelector(".wiz-q:not(.wiz-look-q)").textContent = L("What does your business have?");
    var picks = {}, g = p.querySelector(".modgrid");
    WIZ.forEach(function (w) {
      var l = document.createElement("label"), c = document.createElement("input"); c.type = "checkbox"; c.checked = w[0] === "goods" || w[0] === "fixed";
      picks[w[0]] = c; l.appendChild(c); l.appendChild(document.createTextNode(" " + L(w[1]))); g.appendChild(l);
    });
    var bt = p.querySelector(".btns");
    var go = document.createElement("button"); go.className = "hot"; go.textContent = L("> CREATE");
    go.addEventListener("click", function () {
      var mods = {}; WIZ.forEach(function (w) { if (picks[w[0]].checked) w[2].forEach(function (k) { mods[k] = true; }); });
      var s = E.blank({ company: meta.company, team: meta.team, modules: mods });
      s.name = meta.company || L("My company");
      SPECS.forEach(function (sp) { if (s.modules[sp.key] && sp.key !== "items") { state.current = s; var o = sp.make(); o.id = uid(sp.key); o.enabled = true; s[sp.key].push(o); } });
      if (s.products[0]) { s.channels.concat(s.events, s.batches).forEach(function (x) { x.productId = s.products[0].id; }); s.presale.productId = s.products[0].id; s.presale.enabled = !!mods.presale; }
      state.current = s; state.activeId = null; state.dirty = true;
      renderParams.open = {}; Object.keys(s.modules).forEach(function (k) { if (s.modules[k]) renderParams.open[k] = true; }); renderParams.open.company = true;
      persist(); ov.classList.add("hidden"); renderParams(); renderOutput(); status(L("created: ") + s.name);
    });
    var ex = document.createElement("button"); ex.textContent = L("OPEN THE EXAMPLE (card game)");
    ex.addEventListener("click", function () { ov.classList.add("hidden"); loadPreset("ex-cardgame"); });
    bt.appendChild(go); bt.appendChild(ex);
    if (!firstVisit) { var cancel = document.createElement("button"); cancel.textContent = L("CANCEL"); cancel.addEventListener("click", function () { ov.classList.add("hidden"); }); bt.appendChild(cancel); }
    ov.appendChild(p);
    setTimeout(function () { var i = p.querySelector('.look[aria-checked="true"]'); if (i) i.focus(); }, 50);
  }

  // ---------- JSON share ----------
  function download(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  function exportJson() {
    var data = { format: "cashflow-exe", version: 2, presets: state.userPresets.length ? state.userPresets : [S()], current: S() };
    download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "cashflow-plans_" + today() + ".json");
    status(L("exported plans as .json — send it to a teammate, they use IMPORT .json"));
  }
  function importJson(file) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result), list = d.presets || (d.product || d.products ? [d] : []);
        if (!list.length) throw new Error("no plans in file");
        list.forEach(function (p) { p = E.migrate(p); if (!p.products || !p.modules) throw new Error("not a cash-flow plan"); p.id = uid("my"); p.builtIn = false; state.userPresets.push(p); });
        persist(); renderPresetSelect(); status(L("imported ") + list.length + L(" plan(s). Pick one and LOAD."));
      } catch (e) { status(L("import failed: ") + e.message, true); }
    };
    rd.readAsText(file);
  }

  // ---------- Excel export (course template) ----------
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fileName() {
    var p = findPreset(state.activeId), pn = (p ? p.name : (S().meta.company || "plan")) + (state.dirty && p ? " edited" : "");
    return ("MG11_CF_" + (S().meta.team || "team") + "_" + pn + "_" + today() + ".xlsx").replace(/[\\/:*?"<>|]+/g, "-").replace(/\s{2,}/g, " ");
  }
  var NUMFMT = '#,##0.00\\ "€";[Red]\\-#,##0.00\\ "€";0.00\\ "€"';
  var COLS = "CDEFGHIJKLMN".split("");
  var CF_ROW = { sales: 5, credit: 6, loan: 7, capital: 8, otherIncome: 9, inventory: 12, rent: 13, salaries: 14, marketing: 15, utilities: 16, loanRepay: 17, equipment: 18, misc: 19 };
  var ISR = { productSales: 5, serviceIncome: 6, rawMaterials: 9, directLabour: 10, rent: 14, salaries: 15, marketing: 16, utilities: 17, insurance: 18, other: 21 };

  async function exportXlsx() {
    if (!window.ExcelJS) return status(L("Excel library not loaded yet — wait a second and retry"), true);
    status(L("building workbook…"));
    try {
      var res = await fetch("data/MG11_Cash_Flow_Template.xlsx"); if (!res.ok) throw new Error("template not found (" + res.status + ")");
      var wb = new ExcelJS.Workbook(); await wb.xlsx.load(await res.arrayBuffer());
      var r = E.compute(computable()), y1 = r.rowsY1;
      var cf = wb.getWorksheet("Cash Flow Forecast"), is = wb.getWorksheet("Income Statement"); if (!cf || !is) throw new Error("template sheets missing");
      function put(ws, a, v) { var c = ws.getCell(a); c.value = v; c.numFmt = NUMFMT; c.font = { name: "Arial", size: 11 }; }
      function fx(ws, a, formula, result) { put(ws, a, { formula: formula, result: result }); }
      COLS.forEach(function (col, i) {
        var m = r.months[i];
        if (i === 0) put(cf, "C3", m.opening); else fx(cf, col + "3", COLS[i - 1] + "22", m.opening);
        Object.keys(CF_ROW).forEach(function (k) { put(cf, col + CF_ROW[k], y1[k][i]); });
        fx(cf, col + "10", "SUM(" + col + "5:" + col + "9)", m.inflow); fx(cf, col + "20", "SUM(" + col + "12:" + col + "19)", m.outflow);
        fx(cf, col + "21", col + "10-" + col + "20", m.net); fx(cf, col + "22", col + "3+" + col + "21", m.closing);
      });
      var a1 = r.annual[0];
      fx(cf, "O3", "C3", r.months[0].opening);
      Object.keys(CF_ROW).forEach(function (k) { fx(cf, "O" + CF_ROW[k], "SUM(C" + CF_ROW[k] + ":N" + CF_ROW[k] + ")", a1.totals[k]); });
      fx(cf, "O10", "SUM(O5:O9)", a1.inflow); fx(cf, "O20", "SUM(O12:O19)", a1.outflow); fx(cf, "O21", "O10-O20", a1.net); fx(cf, "O22", "O3+O21", a1.closing);
      ["C", "D", "E"].forEach(function (col, y) {
        var a = r.annual[y];
        if (y === 0) fx(cf, "C26", "C3", a.opening); else fx(cf, col + "26", ["C", "D"][y - 1] + "45", a.opening);
        Object.keys(CF_ROW).forEach(function (k) { var row = CF_ROW[k] + 23; if (y === 0) fx(cf, col + row, "O" + CF_ROW[k], a.totals[k]); else put(cf, col + row, a.totals[k]); });
        fx(cf, col + "33", "SUM(" + col + "28:" + col + "32)", a.inflow); fx(cf, col + "43", "SUM(" + col + "35:" + col + "42)", a.outflow);
        fx(cf, col + "44", col + "33-" + col + "43", a.net); fx(cf, col + "45", col + "26+" + col + "44", a.closing);
      });
      cf.getCell("B19").note = "Miscellaneous includes platform fees, fulfilment, subscriptions, insurance, direct labour, one-off costs, pre-sale fee, net VAT and corporate tax. Generated by cashflow.exe.";
      cf.getCell("B6").note = "Sales paid later (customers pay after N months) arrive here.";
      function isTotals(o, col, base) {
        var rev = o.productSales + o.serviceIncome, cogs = o.rawMaterials + o.directLabour, gross = rev - cogs;
        var opex = o.rent + o.salaries + o.marketing + o.utilities + o.insurance, op = gross - opex, pbt = op + o.other, tax = o.tax || 0;
        var b = function (n) { return col + (n + base); };
        fx(is, b(7), "SUM(" + b(5) + ":" + b(6) + ")", rev); fx(is, b(11), "SUM(" + b(9) + ":" + b(10) + ")", cogs); fx(is, b(12), b(7) + "-" + b(11), gross);
        fx(is, b(19), "SUM(" + b(14) + ":" + b(18) + ")", opex); fx(is, b(20), b(12) + "-" + b(19), op); fx(is, b(22), b(20) + "+" + b(21), pbt);
        put(is, b(23), tax); fx(is, b(24), b(22) + "-" + b(23), pbt - tax);
      }
      var im = r.incomeMonthly;
      COLS.forEach(function (col, i) { var o = {}; Object.keys(ISR).forEach(function (k) { o[k] = im[k][i]; put(is, col + ISR[k], im[k][i]); }); o.tax = 0; isTotals(o, col, 0); });
      var o1 = r.incomeAnnual[0];
      Object.keys(ISR).forEach(function (k) { fx(is, "O" + ISR[k], "SUM(C" + ISR[k] + ":N" + ISR[k] + ")", o1[k]); }); isTotals(o1, "O", 0);
      ["C", "D", "E"].forEach(function (col, y) { var o = r.incomeAnnual[y]; Object.keys(ISR).forEach(function (k) { put(is, col + (ISR[k] + 24), o[k]); }); isTotals(o, col, 24); });
      is.getCell("B9").note = "Raw Materials = units sold x cost per unit (accrual view). In the cash flow, stock is paid when ordered.";
      is.getCell("B21").note = "Other Income / Expenses = platform fees, fulfilment, one-off costs, equipment, loan interest (minus), grants and other income (plus).";
      is.getCell("B23").note = "Tax: corporate tax on yearly profit after earlier losses (rate set in the calculator). Paid in month 12. Monthly cells stay 0.";

      // Assumptions sheet: every module and every value
      var as = wb.addWorksheet("Assumptions"); as.columns = [{ width: 3 }, { width: 44 }, { width: 22 }];
      var rn = 2, s = computable(), P = findPreset(state.activeId);
      function line(a, b, bold) { var row = as.getRow(rn++); row.getCell(2).value = a; if (b !== undefined) row.getCell(3).value = b; row.font = { name: "Arial", size: 11, bold: !!bold }; }
      line((s.meta.company || "Plan") + " — cash-flow assumptions", undefined, true);
      line("Team", s.meta.team || ""); line("Plan", (P ? P.name : s.name) + (state.dirty && P ? " (edited)" : "")); line("Generated", today() + " with cashflow.exe");
      rn++; line("Settings", undefined, true);
      [["Cash at start (€)", s.settings.openingCash], ["VAT rate (%)", s.settings.vatRate], ["Micro-entrepreneur levy (% of revenue)", s.settings.socialPct], ["Corporate tax (%)", s.settings.taxRate]]
        .forEach(function (x) { line(x[0], x[1]); });
      SPECS.forEach(function (sp) {
        var list = (s[sp.key] || []).filter(function (o) { return o.enabled !== false; }); if (!list.length) return;
        rn++; line(sp.title.replace(/[\[\]]/g, "").toUpperCase(), undefined, true);
        list.forEach(function (o) {
          line(o.name, undefined, true);
          sp.fields.forEach(function (fs) {
            var v = o[fs.key]; if (v === undefined || v === "") return;
            if (fs.key === "productId") { var pr = (s.products || []).filter(function (q) { return q.id === v; })[0]; v = pr ? pr.name : v; }
            line("   " + fs.label, typeof v === "boolean" ? (v ? "yes" : "no") : v);
          });
          if (o.monthly && o.monthly.some(function (x) { return x !== "" && x !== null && x !== undefined; })) line("   monthly units Y1", o.monthly.map(function (x) { return x === "" || x === null || x === undefined ? "-" : x; }).join(" | "));
        });
      });
      if (s.presale && s.presale.enabled) { rn++; line("PRE-SALE FEE", undefined, true); line("   pre-orders", s.presale.preorders); line("   fee (%)", s.presale.feePct); line("   month", s.presale.month); }
      rn++; line("Results", undefined, true);
      [["Lowest cash (month " + r.summary.lowMonth + ")", r.summary.lowPoint], ["End of year 1", r.summary.y1End], ["End of year 2", r.summary.y2End], ["End of year 3", r.summary.y3End], ["Year 1 costs", r.summary.y1Costs]]
        .forEach(function (x) { line(x[0], x[1]); as.getRow(rn - 1).getCell(3).numFmt = NUMFMT; });

      download(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName());
      status(L("exported ") + fileName());
    } catch (e) { status(L("export failed: ") + e.message, true); }
  }

  // ---------- buttons ----------
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act");
    if (act === "preset-load") { var v = $("#preset-select").value; if (v) loadPreset(v); }
    else if (act === "preset-save") save(); else if (act === "preset-saveas") saveAs($("#preset-name").value);
    else if (act === "preset-rename") rename($("#preset-name").value); else if (act === "preset-delete") del();
    else if (act === "json-export") exportJson(); else if (act === "new") wizard(); else if (act === "export-xlsx") exportXlsx();
  });
  $("#preset-select").addEventListener("change", function () { var p = findPreset(this.value); $("#preset-note").textContent = p ? L("selected ") + p.name + L(" — press LOAD") + (p.note ? " — " + p.note : "") : ""; });
  $("#json-import").addEventListener("change", function () { if (this.files[0]) importJson(this.files[0]); this.value = ""; });

  // ---------- command line ----------
  function setPath(path, value) {
    var parts = path.split("."), o = S();
    for (var k = 0; k < parts.length - 1; k++) { var key = /^\d+$/.test(parts[k]) ? Number(parts[k]) - 1 : parts[k]; o = o[key]; if (o === undefined) throw new Error(L("no such field: ") + path); }
    var last = parts[parts.length - 1]; if (!(last in o)) throw new Error(L("no such field: ") + path);
    o[last] = isFinite(Number(value)) && value !== "" ? Number(value) : value;
  }
  var SHORT = { price: "products.1.price", cost: "products.1.unitCost", opening: "settings.openingCash", tax: "settings.taxRate", vat: "settings.vatRate", levy: "settings.socialPct" };
  var HELP = [
    "help                        this list",
    "new                         start a new plan (wizard)",
    "ls                          list examples and saved plans",
    "load <number|name>          load a plan",
    "save [name]                 save (or save as <name>)",
    "set <path> <value>          e.g. set products.1.price 19.99 · set staff.2.count 3 · set settings.vatRate 20",
    "set price|cost|opening|tax|vat|levy <value>   shortcuts",
    "set units <channel#> <n>    units per month for channel 1, 2, 3…",
    "modules                     list the parts of the plan (on / off)",
    "export                      download the .xlsx (course template)",
    "json                        download plans as .json to share",
    "clear                       clear this log"
  ].join("\n");
  $("#cli").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var inp = $("#cli-in"), raw = inp.value.trim(); inp.value = ""; if (!raw) return;
    log("C:\\cashflow> " + raw);
    var a = raw.split(/\s+/), cmd = a[0].toLowerCase();
    try {
      if (cmd === "help") log(I.lang === "en" ? HELP : L("HELP"));
      else if (cmd === "new") wizard();
      else if (cmd === "ls") allPresets().forEach(function (p, i) { log((i + 1) + "  " + (p.builtIn ? L("[example] ") : L("[mine] ")) + p.name + (p.id === state.activeId ? "   " + L("<- active") : "")); });
      else if (cmd === "load") {
        var q = a.slice(1).join(" "), list = allPresets(), n = Number(q);
        var p = n ? list[n - 1] : list.filter(function (x) { return x.name.toLowerCase().indexOf(q.toLowerCase()) >= 0; })[0];
        if (!p) throw new Error(L("no plan '") + q + L("' (try ls)")); loadPreset(p.id);
      }
      else if (cmd === "save") { if (a.length > 1) saveAs(a.slice(1).join(" ")); else save(); }
      else if (cmd === "set") {
        if (a[1] === "units") setPath("channels." + a[2] + ".unitsPerMonth", a[3]);
        else if (SHORT[a[1]]) setPath(SHORT[a[1]], a[2]);
        else if (a.length >= 3) setPath(a[1], a.slice(2).join(" "));
        else throw new Error(L("usage: set products.1.price 19.99 (see help)"));
        changed(true); log("ok");
      }
      else if (cmd === "modules") E.ALL_MODULES.forEach(function (k) { log((S().modules[k] ? "[x] " : "[ ] ") + L(MODULE_NAMES[k])); });
      else if (cmd === "export") exportXlsx(); else if (cmd === "json") exportJson();
      else if (cmd === "clear") $("#cli-log").textContent = "";
      else throw new Error((I.lang === "fr" ? "« " : I.lang === "zh" ? "“" : "'") + cmd + L("' is not recognized as an internal or external command. Type help."));
    } catch (e) { log(e.message); }
  });

  // ---------- language + theme ----------
  document.querySelectorAll("[data-lang]").forEach(function (b) {
    b.addEventListener("click", function () { I.set(b.getAttribute("data-lang")); renderParams(); renderOutput(); $("#boot").textContent = bootLines().join("\n"); if (!$("#wizard").classList.contains("hidden")) { if (welcome.open) welcome(); else wizard(); } });
  });
  // setTheme: switch look with a circular reveal growing from (x, y). Every visit starts in hacker mode (not remembered).
  function setTheme(next, x, y) {
    if (document.documentElement.getAttribute("data-theme") === next) return;
    var apply = function () { document.documentElement.setAttribute("data-theme", next); renderOutput(); };
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) { apply(); return; }
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(function () {
      document.documentElement.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
        { duration: 380, easing: "cubic-bezier(.3,0,.2,1)", pseudoElement: "::view-transition-new(root)" });
    });
  }
  function centre(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  // where the user pressed: the pointer position; keyboard presses (no pointer) fall back to the element's centre
  function pressPoint(ev, el) { return ev && ev.detail > 0 && (ev.clientX || ev.clientY) ? [ev.clientX, ev.clientY] : centre(el); }
  var themeBtn = $("#themeBtn");
  themeBtn.addEventListener("click", function () {
    var c = centre(themeBtn);
    setTheme(document.documentElement.getAttribute("data-theme") === "crew" ? "hacker" : "crew", c[0], c[1]);
  });

  function bootLines() {
    return [L("> loading engine .......... ok"), L("> loading examples ........ ") + E.examples.length + L(" found"),
      L("> restoring session ....... ") + (firstVisit ? L("new visitor") : (S().meta.company || S().name || L("custom"))), L("> ready. type help")];
  }
  function boot() {
    var lines = bootLines(), el = $("#boot");
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = lines.join("\n"); return; }
    var k = 0; el.classList.add("cursor");
    (function next() { if (k >= lines.length) { el.classList.remove("cursor"); return; } el.textContent += (k ? "\n" : "") + lines[k++]; setTimeout(next, 180); })();
  }

  I.applyStatic();
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(renderOutput, 150); });
  renderParams.open = { company: firstVisit };
  renderParams(); renderOutput(); boot();
  if (state.migrated) status(L("your plans from the old version were converted to the new format"));
  log(L("type help for commands"));
  if (firstVisit) wizard(); else welcome();
})();
