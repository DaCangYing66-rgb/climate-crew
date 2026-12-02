/* cashflow.exe — UI for the Climate Crew cash-flow engine (js/cf-engine.js).
 * State lives in this browser (localStorage). Export fills the MG11 course template with ExcelJS.
 */
(function () {
  "use strict";
  var E = window.CFEngine;
  var I = window.CFI18N, L = I.L;
  var KEY = "cc-cashflow-v1";
  var ROW_OPTIONS = [
    ["inventory", "Purchase of Inventory / Materials"], ["rent", "Rent"], ["salaries", "Salaries & Wages"],
    ["marketing", "Marketing & Advertising"], ["utilities", "Utilities"], ["loanRepay", "Loan Repayments"],
    ["equipment", "Equipment Purchases"], ["misc", "Miscellaneous Expenses"],
    ["loan", "(in) Loan Proceeds"], ["capital", "(in) Owner's Capital Injection"], ["otherIncome", "(in) Other Income"]
  ];
  var MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var uid = function (p) { return p + "-" + Math.random().toString(36).slice(2, 8); };

  // ---------- state ----------
  var state = load() || { userPresets: [], activeId: "bp-final", current: clone(E.presets[0]), dirty: false, team: "BS2 T4" };
  if (!state.team) state.team = "BS2 T4";

  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); return s && s.current ? s : null; } catch (e) { return null; } }
  var saveTimer;
  function persist() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage blocked: keep working in memory */ } }, 200); }
  function allPresets() { return E.presets.concat(state.userPresets); }
  function findPreset(id) { return allPresets().filter(function (p) { return p.id === id; })[0]; }

  // ---------- formatting ----------
  function eur(x) {
    var v = E.r2(x || 0);
    var s = Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (v < 0 ? "-€" : "€") + s;
  }
  function status(msg, err) { var el = $("#status"); el.innerHTML = ""; var sp = document.createElement("span"); if (err) sp.className = "err"; sp.textContent = (err ? L("ERROR: ") : ">> ") + msg; el.appendChild(sp); log((err ? L("ERROR: ") : "") + msg); }
  function log(msg) { var el = $("#cli-log"); el.textContent += msg + "\n"; el.scrollTop = el.scrollHeight; }

  // ---------- generic field builder ----------
  function field(container, obj, key, label, type, opts) {
    opts = opts || {};
    var id = "f-" + Math.random().toString(36).slice(2, 9);
    var lab = document.createElement("label"); lab.htmlFor = id; lab.textContent = L(label);
    var input;
    if (type === "select") {
      input = document.createElement("select");
      opts.options.forEach(function (o) { var op = document.createElement("option"); op.value = o[0]; op.textContent = L(o[1]); input.appendChild(op); });
      input.value = obj[key] === undefined ? opts.options[0][0] : String(obj[key]);
    } else if (type === "check") {
      input = document.createElement("input"); input.type = "checkbox"; input.checked = obj[key] !== false;
    } else {
      input = document.createElement("input"); input.type = type === "text" ? "text" : "number";
      if (type !== "text") { input.step = opts.step || "any"; input.inputMode = "decimal"; }
      input.value = obj[key] === undefined || obj[key] === null ? "" : obj[key];
      if (opts.placeholder) input.placeholder = opts.placeholder;
    }
    input.id = id;
    input.addEventListener(type === "check" || type === "select" ? "change" : "input", function () {
      var v;
      if (type === "check") v = input.checked;
      else if (type === "text") v = input.value;
      else if (type === "select") v = opts.numeric ? Number(input.value) : input.value;
      else v = input.value === "" ? (opts.allowEmpty ? "" : 0) : Number(input.value);
      obj[key] = v; changed(opts.rerender);
    });
    container.appendChild(lab); container.appendChild(input);
    return input;
  }
  var monthOpts = MONTHS.map(function (m) { return [String(m), "M" + m]; });

  // ---------- render parameter modules ----------
  function renderParams() {
    var s = state.current;
    var f = $("#f-product"); f.innerHTML = "";
    field(f, s.product, "price", "price per game (€)", "number");
    field(f, s.print, "units", "print run Y1 (games)", "number", { step: 1 });
    field(f, s.print, "unitCost", "print cost per game (€)", "number");
    field(f, s.print, "month", "print paid in", "select", { options: monthOpts, numeric: true });
    field(f, s.print, "reprintUnits", "reprint Y2 + Y3 (games/yr)", "number", { step: 1 });

    f = $("#f-presale"); f.innerHTML = "";
    field(f, s.presale, "enabled", "count the fee", "check");
    field(f, s.presale, "preorders", "pre-orders (inside sales)", "number", { step: 1 });
    field(f, s.presale, "feePct", "platform fee (%)", "number");
    field(f, s.presale, "month", "fee paid in", "select", { options: monthOpts, numeric: true });
    field(f, s.presale, "feeRow", "template row", "select", { options: ROW_OPTIONS.slice(0, 8) });

    renderCards("#f-channels", s.channels, "channel", function (box, ch) {
      field(box, ch, "unitsPerMonth", "units / month", "number", { step: 1, rerender: true });
      field(box, ch, "price", "price (empty = default)", "number", { allowEmpty: true, placeholder: String(s.product.price) });
      field(box, ch, "feePct", "fee (% of price)", "number");
      field(box, ch, "feeFixed", "fee (€ per game)", "number");
      field(box, ch, "fulfilPerUnit", "fulfilment (€ per game)", "number");
      field(box, ch, "subscription", "subscription (€ / month)", "number");
    });
    renderCards("#f-events", s.events, "event", function (box, ev) {
      field(box, ev, "month", "month", "select", { options: monthOpts, numeric: true });
      field(box, ev, "units", "games sold", "number", { step: 1 });
      field(box, ev, "price", "price (empty = default)", "number", { allowEmpty: true, placeholder: String(s.product.price) });
      field(box, ev, "cost", "event costs (€)", "number");
      field(box, ev, "costRow", "cost row", "select", { options: ROW_OPTIONS.slice(0, 8) });
      field(box, ev, "repeatYearly", "repeat in Y2 + Y3", "check");
    });
    renderCards("#f-items", s.items, "item", function (box, it) {
      field(box, it, "row", "template row", "select", { options: ROW_OPTIONS });
      field(box, it, "amount", "amount (€)", "number");
      field(box, it, "month", "month", "select", { options: monthOpts, numeric: true });
      field(box, it, "recurrence", "repeats", "select", { options: [["once", "once (Y1 only)"], ["yearly", "every year"], ["monthly", "every month"]] });
    });
    renderMonthly();

    f = $("#f-settings"); f.innerHTML = "";
    field(f, s, "openingCash", "opening cash M1 (€)", "number");
    field(f, s, "taxRate", "corporate tax on profit (%)", "number");
    field(f, state, "team", "team (file name)", "text");

    renderPresetSelect();
  }

  function renderCards(sel, list, kind, body) {
    var root = $(sel); root.innerHTML = "";
    list.forEach(function (obj, i) {
      var card = document.createElement("div"); card.className = "card" + (obj.enabled === false ? " off" : "");
      var head = document.createElement("div"); head.className = "card-head";
      var en = document.createElement("input"); en.type = "checkbox"; en.checked = obj.enabled !== false; en.title = L("on / off"); en.setAttribute("aria-label", L("on / off") + " " + obj.name);
      en.addEventListener("change", function () { obj.enabled = en.checked; card.classList.toggle("off", !en.checked); changed(); });
      var name = document.createElement("input"); name.type = "text"; name.value = obj.name; name.setAttribute("aria-label", L(kind) + " " + L("name"));
      name.addEventListener("input", function () { obj.name = name.value; changed(kind === "channel"); });
      var x = document.createElement("button"); x.className = "x"; x.textContent = "x"; x.title = L("remove"); x.setAttribute("aria-label", L("remove") + " " + obj.name);
      x.addEventListener("click", function () { list.splice(i, 1); changed(true); });
      head.appendChild(en); head.appendChild(name); head.appendChild(x);
      var box = document.createElement("div"); box.className = "fields";
      body(box, obj);
      card.appendChild(head); card.appendChild(box); root.appendChild(card);
    });
  }

  function renderMonthly() {
    var t = $("#f-monthly"); t.innerHTML = "";
    var hr = document.createElement("tr"); hr.appendChild(th(L("channel")));
    MONTHS.forEach(function (m) { hr.appendChild(th("M" + m)); }); t.appendChild(hr);
    state.current.channels.forEach(function (ch) {
      if (!ch.monthly) ch.monthly = [];
      var tr = document.createElement("tr"); var td0 = document.createElement("td"); td0.textContent = ch.name; tr.appendChild(td0);
      MONTHS.forEach(function (m) {
        var td = document.createElement("td"); var inp = document.createElement("input"); inp.type = "number"; inp.step = "1";
        var v = ch.monthly[m - 1]; inp.value = v === undefined || v === null ? "" : v; inp.placeholder = ch.unitsPerMonth;
        inp.setAttribute("aria-label", ch.name + " M" + m);
        inp.addEventListener("input", function () { ch.monthly[m - 1] = inp.value === "" ? "" : Number(inp.value); changed(); });
        td.appendChild(inp); tr.appendChild(td);
      });
      t.appendChild(tr);
    });
  }
  function th(t) { var e = document.createElement("th"); e.textContent = t; return e; }

  function renderPresetSelect() {
    var sel = $("#preset-select"); sel.innerHTML = "";
    allPresets().forEach(function (p) {
      var o = document.createElement("option"); o.value = p.id; o.textContent = (p.builtIn ? L("[built-in] ") : L("[mine] ")) + p.name; sel.appendChild(o);
    });
    sel.value = state.activeId || "bp-final";
    var p = findPreset(state.activeId);
    $("#preset-note").textContent = (p ? p.name + (state.dirty ? L(" (edited, not saved)") : "") + (p.note ? " — " + p.note : "") : L("custom"));
  }

  // ---------- output ----------
  var result;
  function renderOutput() {
    result = E.compute(state.current);
    var s = result.summary;
    var k = [
      [L("lowest cash"), s.lowPoint, L("month") + " " + s.lowMonth],
      [L("end of year 1"), s.y1End, L("cash")],
      [L("end of year 2"), s.y2End, L("cash")],
      [L("end of year 3"), s.y3End, L("cash")],
      [L("year 1 costs"), s.y1Costs, L("total cash out")],
      [L("games sold Y1"), null, Math.round(s.unitsSoldY1) + " " + L("sold") + " / " + Math.round(s.printedY1) + " " + L("printed")]
    ];
    var box = $("#o-summary"); box.innerHTML = "";
    k.forEach(function (row) {
      var d = document.createElement("div"); d.className = "kpi";
      var b = document.createElement("b"); b.textContent = row[1] === null ? Math.round(s.unitsSoldY1) : eur(row[1]);
      if (row[1] !== null && row[1] < 0) b.className = "neg";
      if (row[1] === null && s.unitsSoldY1 > s.printedY1) b.className = "neg";
      var sp = document.createElement("span"); sp.textContent = row[0] + " · " + row[2];
      d.appendChild(b); d.appendChild(sp); box.appendChild(d);
    });
    if (s.unitsSoldY1 > s.printedY1) status(L("Warning: you sell ") + Math.round(s.unitsSoldY1) + L(" games but print only ") + Math.round(s.printedY1) + ".", true);

    // ASCII chart of closing balance
    var vals = result.months.map(function (m) { return m.closing; });
    var max = Math.max.apply(null, vals.map(Math.abs).concat([1]));
    var lines = vals.map(function (v, i) {
      var w = Math.max(8, Math.min(40, Math.floor(($("#o-chart").clientWidth || 600) / 8.5) - 16));
      var n = Math.round(Math.abs(v) / max * w);
      var bar = new Array(n + 1).join(v < 0 ? "▒" : "█");
      var lab = ("M" + (i + 1) + "  ").slice(0, 4);
      return '<span class="' + (v < 0 ? "neg" : "") + '">' + lab + "│" + bar + " " + eur(v) + "</span>";
    });
    $("#o-chart").innerHTML = lines.join("\n");

    renderCashTable($("#o-monthly"), result.years[0].rows, result.months, MONTHS.map(function (m) { return "M" + m; }), true);
    renderAnnual();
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
  function cell(tr, v, isNum) {
    var td = document.createElement("td");
    if (isNum) { td.textContent = eur(v); if (E.r2(v) < 0) td.className = "neg"; } else td.textContent = v;
    tr.appendChild(td);
  }
  // cols: array of {rows-like getter}
  function renderCashTable(t, rows, periods, labels, withTotal) {
    t.innerHTML = "";
    var hr = document.createElement("tr"); hr.appendChild(th(L("Cash Flow Items (€)"))); labels.forEach(function (l) { hr.appendChild(th(l)); });
    if (withTotal) hr.appendChild(th(L("Year 1 Total"))); t.appendChild(hr);
    var op = document.createElement("tr"); cell(op, L("Opening Cash Balance")); periods.forEach(function (p) { cell(op, p.opening, true); });
    if (withTotal) cell(op, periods[0].opening, true); t.appendChild(op);
    CF_LAYOUT.forEach(function (Lb) {
      var tr = document.createElement("tr"); cell(tr, L(Lb[1]));
      if (Lb[0] === "sec") { tr.className = "sec"; periods.forEach(function () { cell(tr, ""); }); if (withTotal) cell(tr, ""); t.appendChild(tr); return; }
      var vals = periods.map(function (p, i) {
        if (Lb[0] === "totIn") return p.inflow; if (Lb[0] === "totOut") return p.outflow;
        if (Lb[0] === "net") return p.net; if (Lb[0] === "close") return p.closing;
        return rows[Lb[0]][i];
      });
      if (["totIn", "totOut", "net", "close"].indexOf(Lb[0]) >= 0) tr.className = "tot";
      vals.forEach(function (v) { cell(tr, v, true); });
      if (withTotal) {
        var tot = Lb[0] === "close" ? periods[periods.length - 1].closing : vals.reduce(function (a, b) { return a + b; }, 0);
        cell(tr, tot, true);
      }
      t.appendChild(tr);
    });
  }
  function renderAnnual() {
    var rows = {}; E.IN_ROWS.concat(E.OUT_ROWS).forEach(function (k) { rows[k] = result.annual.map(function (a) { return a.totals[k]; }); });
    renderCashTable($("#o-annual"), rows, result.annual, (I.lang === "fr" ? ["A1", "A2", "A3"] : ["Y1", "Y2", "Y3"]), false);
  }
  var IS_LAYOUT = [
    ["sec", "Revenue"], ["productSales", "- Product Sales"], ["serviceIncome", "- Service Income"], ["=rev", "Total Revenue"],
    ["sec", "Cost of Goods Sold (COGS)"], ["rawMaterials", "- Raw Materials"], ["directLabour", "- Direct Labour"], ["=cogs", "Total COGS"],
    ["=gross", "Gross Profit (Revenue – COGS)"], ["sec", "Operating Expenses"], ["rent", "- Rent"], ["salaries", "- Salaries & Wages"],
    ["marketing", "- Marketing & Advertising"], ["utilities", "- Utilities"], ["insurance", "- Insurance"], ["=opex", "Total Operating Expenses"],
    ["=op", "Operating Profit"], ["otherIncomeExpenses", "Other Income / Expenses"], ["=pbt", "Net Profit Before Tax"], ["tax", "Tax (if applicable)"], ["=np", "Net Profit After Tax"]
  ];
  function isValue(o, k) {
    var rev = o.productSales + o.serviceIncome, cogs = o.rawMaterials + o.directLabour, gross = rev - cogs;
    var opex = o.rent + o.salaries + o.marketing + o.utilities + o.insurance, op = gross - opex, pbt = op + o.otherIncomeExpenses;
    var tax = o.tax || 0;
    return { "=rev": rev, "=cogs": cogs, "=gross": gross, "=opex": opex, "=op": op, "=pbt": pbt, "=np": pbt - tax, tax: tax }[k] !== undefined
      ? { "=rev": rev, "=cogs": cogs, "=gross": gross, "=opex": opex, "=op": op, "=pbt": pbt, "=np": pbt - tax, tax: tax }[k] : o[k];
  }
  function renderIncome() {
    var t = $("#o-income"); t.innerHTML = "";
    var hr = document.createElement("tr"); hr.appendChild(th(L("Income Statement Items (€)"))); ["Y1", "Y2", "Y3"].forEach(function (l) { hr.appendChild(th(I.lang === "fr" ? l.replace("Y", "A") : l)); }); t.appendChild(hr);
    IS_LAYOUT.forEach(function (Lb) {
      var tr = document.createElement("tr"); cell(tr, L(Lb[1]));
      if (Lb[0] === "sec") { tr.className = "sec"; [0, 1, 2].forEach(function () { cell(tr, ""); }); t.appendChild(tr); return; }
      if (Lb[0].charAt(0) === "=") tr.className = "tot";
      result.incomeAnnual.forEach(function (o) { cell(tr, isValue(o, Lb[0]), true); });
      t.appendChild(tr);
    });
  }

  // ---------- change handling ----------
  function changed(rerenderParams) {
    state.dirty = true; persist();
    if (rerenderParams) renderParams(); else renderPresetSelect();
    renderOutput();
  }

  // ---------- presets ----------
  function loadPreset(id) {
    var p = findPreset(id); if (!p) return status(L("no preset ") + id, true);
    state.current = clone(p); state.activeId = p.id; state.dirty = false; persist(); renderParams(); renderOutput();
    status(L("loaded preset: ") + p.name);
  }
  function saveAs(name) {
    name = (name || "").trim(); if (!name) return status(L("type a name first (field 'name' or: save <name>)"), true);
    var p = clone(state.current); p.id = uid("my"); p.name = name; p.builtIn = false; p.note = "Saved " + new Date().toISOString().slice(0, 10);
    state.userPresets.push(p); state.activeId = p.id; state.current = clone(p); state.dirty = false; persist(); renderParams(); renderOutput();
    status(L("saved preset: ") + name);
  }
  function save() {
    var p = findPreset(state.activeId);
    if (!p || p.builtIn) return saveAs($("#preset-name").value || (p ? p.name + " (copy)" : "my preset"));
    var i = state.userPresets.indexOf(p); var keep = { id: p.id, name: p.name };
    var n = clone(state.current); n.id = keep.id; n.name = keep.name; n.builtIn = false; n.note = "Saved " + new Date().toISOString().slice(0, 10);
    state.userPresets[i] = n; state.dirty = false; persist(); renderPresetSelect(); status(L("saved: ") + n.name);
  }
  function rename(name) {
    var p = findPreset(state.activeId); name = (name || "").trim();
    if (!p || p.builtIn) return status(L("built-in presets cannot be renamed — use SAVE AS"), true);
    if (!name) return status(L("type the new name in the 'name' field"), true);
    p.name = name; state.current.name = name; persist(); renderPresetSelect(); status(L("renamed to ") + name);
  }
  function del() {
    var p = findPreset(state.activeId);
    if (!p || p.builtIn) return status(L("built-in presets cannot be deleted"), true);
    state.userPresets = state.userPresets.filter(function (x) { return x.id !== p.id; });
    persist(); status(L("deleted preset: ") + p.name + L(" (current numbers kept on screen)")); state.activeId = "bp-final"; state.dirty = true; renderPresetSelect();
  }

  // ---------- JSON share ----------
  function download(blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function exportJson() {
    var data = { format: "climate-crew-cashflow", version: 1, presets: state.userPresets.length ? state.userPresets : [state.current], current: state.current };
    download(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), "climate-crew-presets_" + today() + ".json");
    status(L("exported presets as .json — send it to a teammate, they use IMPORT .json"));
  }
  function importJson(file) {
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result); var list = d.presets || (d.product ? [d] : []);
        if (!list.length) throw new Error("no presets in file");
        list.forEach(function (p) { if (!p.product || !p.print || !p.channels) throw new Error("not a cash-flow preset"); p.id = uid("my"); p.builtIn = false; state.userPresets.push(p); });
        persist(); renderPresetSelect(); status(L("imported ") + list.length + L(" preset(s). Pick one and LOAD."));
      } catch (e) { status(L("import failed: ") + e.message, true); }
    };
    rd.readAsText(file);
  }

  // ---------- Excel export (course template) ----------
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fileName() {
    var p = findPreset(state.activeId); var pn = (p ? p.name : "custom") + (state.dirty ? " edited" : "");
    var raw = "MG11_CF_" + (state.team || "BS2 T4") + "_" + pn + "_" + today() + ".xlsx";
    return raw.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s{2,}/g, " ");
  }
  var NUMFMT = '#,##0.00\\ "€";[Red]\\-#,##0.00\\ "€";0.00\\ "€"';
  var COLS = "CDEFGHIJKLMN".split("");
  var CF_ROW = { sales: 5, credit: 6, loan: 7, capital: 8, otherIncome: 9, inventory: 12, rent: 13, salaries: 14, marketing: 15, utilities: 16, loanRepay: 17, equipment: 18, misc: 19 };

  async function exportXlsx() {
    if (!window.ExcelJS) return status(L("Excel library not loaded yet — wait a second and retry"), true);
    status(L("building workbook…"));
    try {
      var res = await fetch("data/MG11_Cash_Flow_Template.xlsx");
      if (!res.ok) throw new Error("template not found (" + res.status + ")");
      var wb = new ExcelJS.Workbook(); await wb.xlsx.load(await res.arrayBuffer());
      var r = E.compute(state.current); var y1 = r.years[0].rows;
      var cf = wb.getWorksheet("Cash Flow Forecast"), is = wb.getWorksheet("Income Statement");
      if (!cf || !is) throw new Error("template sheets missing");
      function put(ws, addr, v) { var c = ws.getCell(addr); c.value = v; c.numFmt = NUMFMT; c.font = { name: "Arial", size: 11 }; }
      function f(ws, addr, formula, result) { put(ws, addr, { formula: formula, result: result }); }
      var R = function (x) { return x; }; // full precision in cells; the number format shows 2 decimals

      // --- Cash Flow Forecast: monthly Y1 ---
      COLS.forEach(function (col, i) {
        var m = r.months[i];
        if (i === 0) put(cf, "C3", R(m.opening)); else f(cf, col + "3", COLS[i - 1] + "22", m.opening);
        Object.keys(CF_ROW).forEach(function (k) { put(cf, col + CF_ROW[k], R(y1[k][i])); });
        f(cf, col + "10", "SUM(" + col + "5:" + col + "9)", m.inflow);
        f(cf, col + "20", "SUM(" + col + "12:" + col + "19)", m.outflow);
        f(cf, col + "21", col + "10-" + col + "20", m.net);
        f(cf, col + "22", col + "3+" + col + "21", m.closing);
      });
      var a1 = r.annual[0];
      f(cf, "O3", "C3", r.months[0].opening);
      Object.keys(CF_ROW).forEach(function (k) { f(cf, "O" + CF_ROW[k], "SUM(C" + CF_ROW[k] + ":N" + CF_ROW[k] + ")", a1.totals[k]); });
      f(cf, "O10", "SUM(O5:O9)", a1.inflow); f(cf, "O20", "SUM(O12:O19)", a1.outflow);
      f(cf, "O21", "O10-O20", a1.net); f(cf, "O22", "O3+O21", a1.closing);

      // --- Cash Flow Forecast: Y1-Y3 ---
      ["C", "D", "E"].forEach(function (col, y) {
        var a = r.annual[y];
        if (y === 0) f(cf, "C26", "C3", a.opening); else f(cf, col + "26", ["C", "D"][y - 1] + "45", a.opening);
        Object.keys(CF_ROW).forEach(function (k) {
          var row = CF_ROW[k] + 23;
          if (y === 0) f(cf, col + row, "O" + CF_ROW[k], a.totals[k]); else put(cf, col + row, R(a.totals[k]));
        });
        f(cf, col + "33", "SUM(" + col + "28:" + col + "32)", a.inflow);
        f(cf, col + "43", "SUM(" + col + "35:" + col + "42)", a.outflow);
        f(cf, col + "44", col + "33-" + col + "43", a.net);
        f(cf, col + "45", col + "26+" + col + "44", a.closing);
      });
      cf.getCell("B19").note = "Includes platform fees (Stripe, Amazon, Fnac), Amazon FBA fulfilment, Fnac subscription, one-off set-up costs and the pre-sale fee. Generated by cashflow.exe, preset: " + (findPreset(state.activeId) || {}).name;

      // --- Income Statement ---
      var ISR = { productSales: 5, serviceIncome: 6, rawMaterials: 9, directLabour: 10, rent: 14, salaries: 15, marketing: 16, utilities: 17, insurance: 18, otherIncomeExpenses: 21 };
      var im = r.incomeMonthly;
      function isTotals(o, col, base) {
        // base = row offset (0 monthly, 24 annual); writes template total rows with cached results
        var rev = o.productSales + o.serviceIncome, cogs = o.rawMaterials + o.directLabour, gross = rev - cogs;
        var opex = o.rent + o.salaries + o.marketing + o.utilities + o.insurance, op = gross - opex, pbt = op + o.otherIncomeExpenses, tax = o.tax || 0;
        var b = function (n) { return col + (n + base); };
        f(is, b(7), "SUM(" + b(5) + ":" + b(6) + ")", rev);
        f(is, b(11), "SUM(" + b(9) + ":" + b(10) + ")", cogs);
        f(is, b(12), b(7) + "-" + b(11), gross);
        f(is, b(19), "SUM(" + b(14) + ":" + b(18) + ")", opex);
        f(is, b(20), b(12) + "-" + b(19), op);
        f(is, b(22), b(20) + "+" + b(21), pbt);
        put(is, b(23), R(tax));
        f(is, b(24), b(22) + "-" + b(23), pbt - tax);
      }
      COLS.forEach(function (col, i) {
        var o = {}; Object.keys(ISR).forEach(function (k) { o[k] = im[k][i]; put(is, col + ISR[k], R(im[k][i])); }); o.tax = 0;
        isTotals(o, col, 0);
      });
      var o1 = r.incomeAnnual[0];
      Object.keys(ISR).forEach(function (k) { f(is, "O" + ISR[k], "SUM(C" + ISR[k] + ":N" + ISR[k] + ")", o1[k]); });
      isTotals(o1, "O", 0);
      ["C", "D", "E"].forEach(function (col, y) {
        var o = r.incomeAnnual[y];
        Object.keys(ISR).forEach(function (k) { put(is, col + (ISR[k] + 24), R(o[k])); });
        isTotals(o, col, 24);
      });
      is.getCell("B9").note = "Raw Materials = games sold x print cost per game (accrual view). In the cash flow the whole print run is paid when ordered.";
      is.getCell("B21").note = "Other Income / Expenses = platform fees, fulfilment, subscriptions, one-off set-up costs, pre-sale fee and equipment (template has no separate row for them).";
      is.getCell("B23").note = "Tax: " + state.current.taxRate + "% on yearly profit after earlier losses are deducted (French reduced corporate tax rate 15% up to EUR 42,500). Paid in month 12 under Miscellaneous in the cash flow. Monthly cells stay 0.";

      // --- Assumptions sheet ---
      var as = wb.addWorksheet("Assumptions");
      as.columns = [{ width: 4 }, { width: 46 }, { width: 18 }, { width: 14 }, { width: 18 }];
      var rowN = 2;
      function line(a, b, c, d, bold) { var rr = as.getRow(rowN++); rr.getCell(2).value = a; if (b !== undefined) rr.getCell(3).value = b; if (c !== undefined) rr.getCell(4).value = c; if (d !== undefined) rr.getCell(5).value = d; rr.font = { name: "Arial", size: 11, bold: !!bold }; }
      var s = state.current, P = findPreset(state.activeId);
      line("Climate Crew — cash-flow assumptions", undefined, undefined, undefined, true);
      line("Preset", (P ? P.name : "custom") + (state.dirty ? " (edited)" : "")); line("Generated", today()); if (s.note) line("Note", s.note);
      rowN++;
      line("Parameter", "Value", undefined, undefined, true);
      [["Price per game (€)", s.product.price], ["Print run Y1 (games)", s.print.units], ["Print cost per game (€)", s.print.unitCost], ["Print paid in month", s.print.month],
       ["Reprint Y2 and Y3 (games/year)", s.print.reprintUnits], ["Pre-orders (part of sales)", s.presale.preorders], ["Pre-sale fee (%)", s.presale.feePct],
       ["Pre-sale fee counted", s.presale.enabled !== false ? "yes" : "no"], ["Opening cash (€)", s.openingCash], ["Tax on positive profit (%)", s.taxRate]].forEach(function (x) { line(x[0], x[1]); });
      rowN++;
      line("Sales channel", "Games / month", "Fee %", "Fee € + fulfilment €", true);
      s.channels.forEach(function (c) { if (c.enabled !== false) line(c.name, c.unitsPerMonth, c.feePct, c.feeFixed + " + " + c.fulfilPerUnit + (c.subscription ? " (+" + c.subscription + "/month)" : "")); });
      rowN++;
      line("Sales event", "Month", "Games", "Costs (€)", true);
      s.events.forEach(function (e) { if (e.enabled !== false) line(e.name, "M" + e.month, e.units, e.cost); });
      rowN++;
      line("Cost / income item", "Amount (€)", "Month", "Repeats", true);
      s.items.forEach(function (it) { if (it.enabled !== false) line(it.name + " → " + E.CATEGORY_LABELS[it.row], it.amount, "M" + it.month, it.recurrence); });
      rowN++;
      line("Results", undefined, undefined, undefined, true);
      [["Lowest cash (month " + r.summary.lowMonth + ")", r.summary.lowPoint], ["End of year 1", r.summary.y1End], ["End of year 2", r.summary.y2End], ["End of year 3", r.summary.y3End], ["Year 1 costs", r.summary.y1Costs]]
        .forEach(function (x) { line(x[0], R(x[1])); as.getRow(rowN - 1).getCell(3).numFmt = NUMFMT; });

      var buf = await wb.xlsx.writeBuffer();
      var name = fileName();
      download(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name);
      status(L("exported ") + name);
    } catch (e) { status(L("export failed: ") + e.message, true); }
  }

  // ---------- buttons ----------
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-act]"); if (!b) return;
    var act = b.getAttribute("data-act"), s = state.current;
    if (act === "preset-load") loadPreset($("#preset-select").value);
    else if (act === "preset-save") save();
    else if (act === "preset-saveas") saveAs($("#preset-name").value);
    else if (act === "preset-rename") rename($("#preset-name").value);
    else if (act === "preset-delete") del();
    else if (act === "json-export") exportJson();
    else if (act === "reset") loadPreset("bp-final");
    else if (act === "export-xlsx") exportXlsx();
    else if (act === "add-channel") { s.channels.push({ id: uid("ch"), name: L("New channel"), enabled: true, unitsPerMonth: 10, feePct: 0, feeFixed: 0, fulfilPerUnit: 0, subscription: 0, monthly: [] }); changed(true); }
    else if (act === "add-event") { s.events.push({ id: uid("ev"), name: L("New event"), enabled: true, month: 6, units: 50, cost: 0, costRow: "marketing", repeatYearly: true }); changed(true); }
    else if (act === "add-item") { s.items.push({ id: uid("it"), name: L("New item"), enabled: true, row: "misc", amount: 100, month: 1, recurrence: "once" }); changed(true); }
  });
  $("#preset-select").addEventListener("change", function () { var p = findPreset(this.value); $("#preset-note").textContent = p ? L("selected ") + p.name + L(" — press LOAD") + (p.note ? " — " + p.note : "") : ""; });
  $("#json-import").addEventListener("change", function () { if (this.files[0]) importJson(this.files[0]); this.value = ""; });

  // ---------- command line ----------
  var SET = {
    price: function (v) { state.current.product.price = v; }, cost: function (v) { state.current.print.unitCost = v; },
    print: function (v) { state.current.print.units = v; }, reprint: function (v) { state.current.print.reprintUnits = v; },
    preorders: function (v) { state.current.presale.preorders = v; }, opening: function (v) { state.current.openingCash = v; },
    tax: function (v) { state.current.taxRate = v; }
  };
  var HELP = [
    "help                      this list",
    "ls                        list presets",
    "load <number|name>        load a preset",
    "save [name]               save (or save as <name>)",
    "set price|cost|print|reprint|preorders|opening|tax <value>",
    "set units <channel#> <n>  games per month for channel 1, 2, 3…",
    "export                    download the .xlsx (course template)",
    "json                      download presets as .json to share",
    "reset                     back to BP final (SAS)",
    "clear                     clear this log"
  ].join("\n");
  $("#cli").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var inp = $("#cli-in"), raw = inp.value.trim(); inp.value = ""; if (!raw) return;
    log("C:\\climate-crew> " + raw);
    var a = raw.split(/\s+/), cmd = a[0].toLowerCase();
    try {
      if (cmd === "help") log(I.lang === "fr" ? L("HELP") : HELP);
      else if (cmd === "ls") allPresets().forEach(function (p, i) { log((i + 1) + "  " + (p.builtIn ? "[built-in] " : "[mine]     ") + p.name + (p.id === state.activeId ? "   " + L("<- active") : "")); });
      else if (cmd === "load") {
        var q = a.slice(1).join(" "), list = allPresets(), n = Number(q);
        var p = n ? list[n - 1] : list.filter(function (x) { return x.name.toLowerCase().indexOf(q.toLowerCase()) >= 0; })[0];
        if (!p) throw new Error(L("no preset '") + q + L("' (try ls)")); loadPreset(p.id);
      }
      else if (cmd === "save") { if (a.length > 1) saveAs(a.slice(1).join(" ")); else save(); }
      else if (cmd === "set") {
        if (a[1] === "units") {
          var ch = state.current.channels[Number(a[2]) - 1]; if (!ch) throw new Error(L("no channel ") + a[2]);
          ch.unitsPerMonth = Number(a[3]); changed(true); log(ch.name + " = " + a[3] + L(" / month"));
        } else {
          var fn = SET[a[1]], v = Number(a[2]); if (!fn || !isFinite(v)) throw new Error(L("usage: set price 19.99 (see help)"));
          fn(v); changed(true); log(a[1] + " = " + v);
        }
      }
      else if (cmd === "export") exportXlsx();
      else if (cmd === "json") exportJson();
      else if (cmd === "reset") loadPreset("bp-final");
      else if (cmd === "clear") $("#cli-log").textContent = "";
      else throw new Error((I.lang === "fr" ? "« " : "'") + cmd + L("' is not recognized as an internal or external command. Type help."));
    } catch (e) { log(e.message); }
  });

  // ---------- boot ----------
  function bootLines() {
    return [L("> loading engine .......... ok"), L("> loading presets ......... ") + allPresets().length + L(" found"), L("> restoring session ....... ") + (state.dirty ? L("edited copy of ") : "") + ((findPreset(state.activeId) || {}).name || L("custom")), L("> ready. type help")];
  }
  function boot() {
    var lines = bootLines();
    var el = $("#boot");
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = lines.join("\n"); return; }
    var i = 0; el.classList.add("cursor");
    (function next() { if (i >= lines.length) { el.classList.remove("cursor"); return; } el.textContent += (i ? "\n" : "") + lines[i++]; setTimeout(next, 180); })();
  }

  // ---------- language ----------
  $("#langBtn").addEventListener("click", function () { I.toggle(); renderParams(); renderOutput(); $("#boot").textContent = bootLines().join("\n"); });

  // ---------- theme: hacker (default on every visit) <-> Climate Crew colours ----------
  // The switch grows as a circle from the button (View Transitions API); without support, or with
  // "reduce motion" on, the colours change at once.
  var themeBtn = $("#themeBtn");
  themeBtn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-theme") === "crew" ? "hacker" : "crew";
    var r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    var apply = function () { document.documentElement.setAttribute("data-theme", next); renderOutput(); };
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) { apply(); return; }
    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(function () {
      document.documentElement.animate(
        { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + radius + "px at " + x + "px " + y + "px)"] },
        { duration: 380, easing: "cubic-bezier(.3,0,.2,1)", pseudoElement: "::view-transition-new(root)" });
    });
  });

  I.applyStatic();
  var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(renderOutput, 150); });
  renderParams(); renderOutput(); boot();
  log(L("type help for commands"));
})();
