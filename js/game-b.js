/* =====================================================================
   Version B（规则 2：入门盒「第一个十年」v0.1）的游戏流程
   你扮演阳光城，对手是 3 座电脑城市（前 3 回合照开局指南走）
   规则数据来自 rules-b.js；这里只负责「流程 + 画面」
   ===================================================================== */
window.GameB = (function () {
  const R = window.RULES_B;
  const $ = id => document.getElementById(id);
  const STOP = { stop: true };
  // 等待：开新局时旧局在这里被打断；演示没人看时停住
  async function wait(ms) {
    const run = S && S.run;
    await new Promise(r => setTimeout(r, ms * (S && S.mode === "demo" ? 1.2 : 1)));
    while (S && S.run === run && S.mode === "demo" && !visible()) await new Promise(r => setTimeout(r, 400));
    if (!S || S.run !== run) throw STOP;
  }
  function visible() {
    const t = $("tableB"); if (t.classList.contains("hidden")) return false;
    const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
  }
  let coach = null;
  const F = Object.fromEntries(R.facilities.map(f => [f.id, f]));
  let S = null, city = null;

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const zoneOf = c => R.zones.slice().reverse().find(z => c.tokens >= z.min);
  const slotMax = c => R.slots.find(s => c.prosperity <= s.upTo).max;
  const log = html => { const li = document.createElement("li"); li.innerHTML = html; $("logB").querySelector("ol").prepend(li); };
  const shields = (c, hz) => c.facilities.reduce((n, id) => n + ((F[id].shields || {})[hz] || 0), 0);
  const costOf = id => Math.max(0, F[id].cost - (S.tech && F[id].clean ? 2 : 0));

  /* ---------- 画面 ---------- */
  function render() {
    const zc = c => "zone-" + zoneOf(c).name;
    $("oppsB").innerHTML = S.cities.slice(1).map((c, i) =>
      '<div class="opp' + (S.active === i + 1 ? " turn" : "") + '"><b>' + c.name + '</b>' +
      '<div class="mini"><span>⭐ ' + c.prosperity + '</span><span>🪙 ' + c.gold + '</span><span class="' + zc(c) + '">💨 ' + c.tokens + '</span></div>' +
      '<div>' + c.facilities.map(id => F[id].icon).join(" ") + '</div></div>').join("");
    const me = S.cities[0];
    $("meB").className = "me-bar" + (S.active === 0 ? " turn" : "");
    $("meB").innerHTML = "<b>" + me.name + (S.mode === "demo" ? " (computer)" : " (you)") + "</b><br>⭐ Prosperity <b>" + me.prosperity + "</b> · 🪙 Gold <b>" + me.gold +
      "</b> · <span class='" + zc(me) + "'>💨 Smoke " + me.tokens + " (" + zoneOf(me).name + ")</span> · 🏗 " + me.facilities.length + "/" + slotMax(me);
    const g = S.global;
    $("climateB").innerHTML = "<b>Shared sky</b>Round " + S.round + " / " + R.rounds +
      '<div class="bar"><i style="height:' + Math.min(100, g / 60 * 100) + '%"></i>' +
      '<s style="bottom:' + (24 / 60 * 100) + '%"></s><s style="bottom:' + (42 / 60 * 100) + '%"></s></div>' +
      "Smoke in the sky: <b>" + g + "</b>Stage " + S.stage + (S.stage < 3 ? " · next at " + (S.stage === 1 ? R.stage2At : R.stage3At) : "");
    // 3D 城市同步
    city.setFacilities(me.facilities); city.setProsperity(me.prosperity);
    S.cities.slice(1).forEach((c, i) => { city.setFacilities(c.facilities, i); city.setProsperity(c.prosperity, i); });
    city.setHaze(g / 60);
  }
  function renderHand(enabled) {
    const hand = $("handB"); hand.innerHTML = "";
    const me = S.cities[0];
    R.facilities.forEach(f => {
      const c = Cards.facilityCard(f);
      const cost = costOf(f.id);
      c.querySelector(".pts").textContent = cost;
      if (!enabled || me.gold < cost) c.classList.add("unaffordable");
      hand.appendChild(c);
    });
    Cards.layoutFan(hand);
  }
  function floatAt(txt, color, x, y) {
    const f = Cards.el("div", "float", txt);
    f.style.color = color; f.style.left = x; f.style.top = y;
    $("tableB").appendChild(f); setTimeout(() => f.remove(), 1400);
  }
  async function showEvent(ev) {
    const isDis = ev.kind === "disaster";
    const ico = isDis ? R.hazardIcon[ev.hazard] : { calm: "🌤️", summit: "🤝", tech: "💡", aid: "🎁", protest: "📢" }[ev.kind];
    const text = isDis ? "Every city loses " + ev.loss + " prosperity. Each matching shield blocks 1. Yellow/red cities lose 1 more." +
      (ev.level >= 2 ? " Cities without a shield: best facility stops next round." : "") : R.eventText[ev.kind];
    $("eventB").innerHTML = '<div class="ecard ' + (isDis ? "" : "calm") + '"><div class="big-ico">' + ico + '</div><h4>' + ev.name + '</h4><p>' + text + '</p></div>';
    if (isDis) city.disaster(ev.hazard);
    await wait(2600);
    $("eventB").innerHTML = "";
  }
  function prompt(msg, buttons) {
    const p = $("promptB"); p.innerHTML = '<span class="msg">' + msg + '</span>';
    return new Promise(res => {
      (buttons || []).forEach(b => {
        const btn = Cards.el("button", "btn " + (b.ghost ? "ghost" : "primary"), b.label);
        btn.onclick = () => { p.innerHTML = ""; res(b.value); };
        p.appendChild(btn);
      });
    });
  }

  /* ---------- 规则步骤 ---------- */
  function production() {
    S.cities.forEach((c, ci) => {
      let dp = 0, dg = 0, dt = 0;
      c.facilities.forEach((id, k) => {
        if (c.halted === k) return;                 // 停产的设施本回合不生产
        dp += F[id].pro; dg += F[id].gold; dt += F[id].emit;
      });
      const rec = c.facilities.filter(id => F[id].recycle).length;
      c.prosperity += dp; c.gold += dg; c.tokens += dt; S.global += dt;
      const back = Math.min(rec, c.tokens); c.tokens -= back; S.global = Math.max(0, S.global - back);
      if (zoneOf(c).tax) c.gold += R.tax;
      c.halted = -1;
      if (ci === 0) { floatAt("+" + dp + " ⭐", "#F7C93B", "45%", "300px"); if (dt) floatAt("+" + dt + " 💨", "#ccc", "55%", "330px"); }
    });
    log("Round " + S.round + " · production. Sky smoke now <b>" + S.global + "</b>");
  }
  function climateCheck() {
    if (S.stage === 1 && S.global >= R.stage2At) { S.deck = shuffle(S.deck.concat(R.events.stage2.slice())); S.stage = 2; log("<b>Climate stage 2:</b> bigger disasters are now in the deck"); }
    if (S.stage === 2 && S.global >= R.stage3At) { S.deck = shuffle(S.deck.concat(R.events.stage3.slice())); S.stage = 3; log("<b>Climate stage 3:</b> extreme disasters are now in the deck"); }
  }
  async function eventStep(depth) {
    if (!S.deck.length) S.deck = shuffle(R.events.stage1.slice());
    const ev = S.deck.pop();
    await showEvent(ev);
    if (ev.kind === "disaster") {
      S.cities.forEach((c, ci) => {
        const sh = shields(c, ev.hazard);
        const loss = Math.max(0, ev.loss - sh) + zoneOf(c).extraLoss;
        c.prosperity = Math.max(0, c.prosperity - loss);
        if (ev.level >= 2 && sh === 0 && c.facilities.length) {
          let best = 0; c.facilities.forEach((id, k) => { if (F[id].pro > F[c.facilities[best]].pro) best = k; });
          c.halted = best;
        }
        if (ci === 0) floatAt("−" + loss + " ⭐", "#ff8b70", "48%", "300px");
      });
      log("<b>" + ev.name + "</b> hit every city");
    } else if (ev.kind === "summit") {
      const me = S.cities[0];
      const opts = [0, 1, 2, 3].filter(v => v <= me.gold).map(v => ({ label: "Pay " + v, value: v, ghost: v === 0 }));
      const mine = S.mode === "demo" ? Math.min(2, me.gold) : await prompt("Climate Summit: how much gold do you pay? (target: 8 in total)", opts);
      let total = mine; me.gold -= mine;
      S.cities.slice(1).forEach(c => { const v = Math.min(2, c.gold); c.gold -= v; total += v; });
      if (total >= R.summitTarget) {
        S.cities.forEach(c => { const b = Math.min(2, c.tokens); c.tokens -= b; S.global = Math.max(0, S.global - b); });
        log("<b>Climate Summit</b> succeeded (" + total + " gold): every city removes 2 smoke");
      } else {
        log("<b>Climate Summit</b> failed (" + total + " gold): flip another event");
        render(); if ((depth || 0) < 2) await eventStep((depth || 0) + 1);
      }
    } else if (ev.kind === "tech") { S.tech = true; log("<b>Tech Breakthrough:</b> clean facilities −2 gold this round"); }
    else if (ev.kind === "aid") {
      const low = S.cities.reduce((a, c) => c.prosperity < a.prosperity ? c : a); low.gold += 3; log("<b>International Aid:</b> " + low.name + " +3 gold");
    } else if (ev.kind === "protest") {
      S.cities.forEach(c => { if (zoneOf(c).name !== "green") { if (c.gold >= 2) c.gold -= 2; else c.prosperity = Math.max(0, c.prosperity - 2); } });
      log("<b>Public Protest:</b> smoky cities pay 2");
    } else log("<b>" + ev.name + "</b>: nothing happens");
    render();
  }

  function build(c, id, demolishIdx) {
    if (demolishIdx != null && demolishIdx >= 0) c.facilities.splice(demolishIdx, 1);
    c.gold -= costOf(id); c.facilities.push(id);
  }
  function botAction(c) {
    const free = c.facilities.length < slotMax(c);
    const guide = S.round <= 3 ? c.guide[S.round - 1] : null;
    let want = guide;
    if (!want) {
      const pref = { "Sun City": ["solar", "market", "factory"], "Harbor City": ["coal", "factory"], "Forest Town": ["factory", "market"], "Market Town": ["solar", "market"] }[c.name] || ["market"];
      want = pref.find(id => c.gold >= costOf(id)) || "save";
    }
    if (want !== "save" && c.gold >= costOf(want)) {
      if (free) { build(c, want); return "built " + F[want].name; }
      const mk = c.facilities.indexOf("market");
      if (mk >= 0 && want !== "market" && F[want].pro > 1) { build(c, want, mk); return "replaced Market Street with " + F[want].name; }
    }
    c.gold += R.saveGold; return "saved 1 gold";
  }
  async function humanAction() {
    const me = S.cities[0];
    renderHand(true);
    if (S.mode === "demo") {
      await wait(900);
      const what = botAction(me); log("<b>Sun City</b> " + what);
      await wait(300); renderHand(false); render(); return;
    }
    if (S.mode === "guide" && !S.tipAct) {
      S.tipAct = true;
      await coach.say("Your move. Each card is a facility you can build. Grey cards cost more gold than you have. For the first 3 rounds, the starter guide tells you a good choice.", { target: $("handB") });
    }
    const hint = S.round <= 3 ? " Starter guide suggests: <b>" + F[me.guide[S.round - 1]].name + "</b>." : "";
    const choice = await new Promise(res => {
      $("promptB").innerHTML = '<span class="msg">Your action: click a card to build, or save.' + hint + '</span>';
      const sv = Cards.el("button", "btn ghost", "Save +1 gold"); sv.onclick = () => res("save"); $("promptB").appendChild(sv);
      [...$("handB").children].forEach(card => card.onclick = () => { if (me.gold >= costOf(card.dataset.id)) res(card.dataset.id); });
    });
    $("promptB").innerHTML = "";
    if (choice === "save") { me.gold += R.saveGold; log("<b>You</b> saved 1 gold"); renderHand(false); return; }
    let demo = null;
    if (me.facilities.length >= slotMax(me)) {
      demo = await prompt("Your city is full. Remove one facility first (free):",
        me.facilities.map((id, k) => ({ label: F[id].icon + " " + F[id].name, value: k })).concat([{ label: "Cancel", value: -9, ghost: true }]));
      if (demo === -9) return humanAction();
    }
    const card = [...$("handB").children].find(c => c.dataset.id === choice);
    if (card) card.classList.add("leave");
    build(me, choice, demo);
    log("<b>You</b> built " + F[choice].name);
    await wait(450); renderHand(false); render();
  }
  async function actionStep() {
    const order = S.cities.map((c, i) => i).sort((a, b) => S.cities[a].prosperity - S.cities[b].prosperity);
    for (const i of order) {
      S.active = i; render();
      if (i === 0) await humanAction();
      else { await wait(650); const what = botAction(S.cities[i]); log("<b>" + S.cities[i].name + "</b> " + what); render(); }
    }
    S.active = -1; S.tech = false;
  }

  async function loop() {
    try { await rounds(); } catch (e) { if (e !== STOP) throw e; }
  }
  async function rounds() {
    const run = S.run;
    if (S.mode === "guide") await coach.say("You run <b>Sun City</b>. The other three cities are the computer. The game lasts " + R.rounds + " rounds; each round has four steps: produce, climate check, event, act.", { target: $("meB") });
    for (S.round = 1; S.round <= R.rounds; S.round++) {
      if (!S || S.run !== run) return;
      render(); production(); render(); await wait(1100);
      if (S.mode === "guide" && S.round === 1) await coach.say("<b>Produce.</b> Your buildings made prosperity ⭐ and gold 🪙. Factories also push smoke 💨 into the <b>shared sky</b> on the right. More smoke means bigger disasters, for everyone.", { target: $("climateB") });
      climateCheck(); render();
      if (S.mode === "guide" && S.round === 1) await coach.say("<b>Event.</b> Each round one event card is flipped. Disasters cost every city prosperity; shields from the right buildings block part of it.", { target: $("eventB") });
      await eventStep(0); if (S.run !== run) return;
      await actionStep(); if (S.run !== run) return;
      if (S.mode === "guide" && S.round === 1) { await coach.say("That is one round. Seven to go. Highest score wins: prosperity minus a penalty if your own city is smoky.", { label: "Play on" }); coach.hide(); S.mode = "play"; }
      const rich = S.cities.filter(c => c.prosperity >= R.endProsperity).length;
      if (rich >= S.cities.length / 2) { log("Half the cities reached " + R.endProsperity + " prosperity"); break; }
    }
    finish();
  }

  function finish() {
    S.ended = true; coach.hide();
    if (S.mode === "demo") { const run = S.run; setTimeout(() => { if (S && S.run === run && visible()) start("demo"); }, 5000); }
    const rows = S.cities.map(c => ({ name: c.name, p: c.prosperity, z: zoneOf(c), t: c.tokens, score: c.prosperity - zoneOf(c).endPenalty - (R.tokenPenalty || 0) * c.tokens }))
      .sort((a, b) => b.score - a.score || a.t - b.t);
    const ov = $("startB");
    ov.innerHTML = '<div class="panel result"><h3>' + (rows[0].name === S.cities[0].name ? "Sun City wins! 🎉" : rows[0].name + " wins") + '</h3>' +
      '<table><tr><th>City</th><th>⭐</th><th>Smoke</th><th>Zone</th><th>Score</th></tr>' +
      rows.map(r => '<tr><td>' + r.name + '</td><td>' + r.p + '</td><td>' + r.t + '</td><td class="zone-' + r.z.name + '">' + r.z.name + ' (−' + r.z.endPenalty + ')</td><td><b>' + r.score + '</b></td></tr>').join("") +
      '</table><p class="tiny">Score = prosperity − zone penalty' + (R.tokenPenalty ? ' − ' + R.tokenPenalty + ' per smoke token' : '') + '. Rules: ' + (window.labVersion ? labVersion('B') : R.version) + '</p>' +
      '<div class="row-btns"><button class="btn primary" data-go="play">Play again</button><button class="btn ghost" data-go="guide">Play with tips</button><button class="btn ghost" data-go="demo">Watch a demo</button></div></div>';
    ov.classList.remove("hidden");
    wire(ov);
  }

  function start(mode) {
    mode = typeof mode === "string" ? mode : "play";
    $("logB").querySelector("ol").innerHTML = "";
    $("promptB").innerHTML = ""; $("eventB").innerHTML = ""; coach.hide();
    const order = [1, 0, 2, 3];   // 你 = 阳光城；对手 = 港湾城、森林镇、集市镇
    S = { run: Math.random(), mode, round: 1, global: 0, stage: 1, tech: false, active: -1, deck: shuffle(R.events.stage1.slice()),
      cities: order.map((k, i) => Object.assign({ facilities: [], halted: -1, human: i === 0 }, R.start, R.cities[k])) };
    $("startB").classList.add("hidden");
    $("tableB").classList.toggle("demo", mode === "demo");
    $("demoBarB").classList.toggle("hidden", mode !== "demo");
    log("New game · rules " + (window.labVersion ? labVersion("B") : R.version));
    renderHand(false); render(); loop();
  }

  function init(night) {
    city = City3D($("cityB"), { others: [1, 2, 3], camera: { r: 31, h: 21 }, lookY: -2, spin: .03, night: true, mainRadius: 7 });
    Cards.attachHover($("handB"));
    coach = Coach($("tableB"));
    SETUP = $("startB").innerHTML; $("startB").classList.add("hidden");
    wire($("startB")); wire($("demoBarB"));
    new IntersectionObserver(es => { if (es[0].isIntersecting) autoDemo(); }, { threshold: .25 }).observe($("tableB"));
    $("logB").querySelector(".log-toggle").onclick = () => $("logB").classList.toggle("open");
  }
  function wire(root) {
    root.querySelectorAll("[data-go]").forEach(b => b.onclick = () => {
      if (b.dataset.go === "setup") { if (S) { S.run = Math.random(); S.setup = true; } $("startB").innerHTML = SETUP; $("startB").classList.remove("hidden"); wire($("startB")); return; }
      start(b.dataset.go);
    });
  }
  let SETUP = "";
  function autoDemo() { if (!S || (S.ended && S.mode === "demo")) start("demo"); }
  return { init, city: () => city, autoDemo };
})();
