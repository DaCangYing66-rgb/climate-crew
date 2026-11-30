/* =====================================================================
   Version C（Climate Crew 合作版）的游戏流程
   规则数据来自 rules-c.js；这里只负责「流程 + 画面」
   三种模式：
     demo     电脑坐满所有座位，自己打，给不想上手的人看（实验室默认）
     play     你坐 0 号位，其他队友是电脑
     tutorial 新手引导：牌堆是事先排好的，教练气泡一步一步讲
   ===================================================================== */
window.GameC = (function () {
  const R = window.RULES_C;
  const $ = id => document.getElementById(id);
  const A = Object.fromEntries(R.actions.map(a => [a.id, a]));
  const P = Object.fromEntries(R.problems.map(p => [p.id, p]));
  const NAMES = ["You", "Lina", "Theo", "Maya", "Noah", "Zoe"];
  const STOP = { stop: true };          // 开新局时，旧局的流程收到它就安静退出
  let S = null, coach = null;

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const left = i => (i + 1) % S.players.length;
  const isHuman = i => i === 0 && S.mode !== "demo";
  const fits = (card, prob) => P[prob].match.includes(card);
  const log = html => { const li = document.createElement("li"); li.innerHTML = html; $("logC").querySelector("ol").prepend(li); };

  // 等待：开新局后旧局在这里被打断
  async function sleep(ms) {
    const run = S.run;
    await new Promise(r => setTimeout(r, ms * (S.mode === "demo" ? 1.2 : 1)));
    // 演示时如果没人看（滚走了或切到别的标签），就停在这里等，省电，也保证回来时接着看
    while (S && S.run === run && S.mode === "demo" && !visible()) await new Promise(r => setTimeout(r, 400));
    if (!S || S.run !== run) throw STOP;
  }
  async function guard(p) { const run = S.run; const v = await p; if (!S || S.run !== run) throw STOP; return v; }

  /* ---------------- 牌堆 ---------------- */
  function draw() {
    if (!S.deck.length) {
      if (!S.discard.length) return null;
      S.deck = shuffle(S.discard); S.discard = [];
      log("Action pile empty: the discards are shuffled back in");
    }
    return S.deck.pop();
  }
  function refill() { S.players.forEach(p => { while (p.hand.length < S.cfg.handSize) { const c = draw(); if (!c) break; p.hand.push(c); } }); }
  function take(id) { const k = S.deck.indexOf(id); if (k >= 0) S.deck.splice(k, 1); return id; }

  /* ---------------- 画面 ---------------- */
  function render() {
    const n = S.players.length, act = S.active;
    $("oppsC").innerHTML = S.players.slice(1).map((p, k) => {
      const i = k + 1;
      const tag = act >= 0 && i === left(act) && act !== i ? '<span class="tag">tries next if wrong</span>' : "";
      return '<div class="opp' + (act === i ? " turn" : "") + '" data-seat="' + i + '"><b>' + p.name + '</b><div class="mini"><span>🂠 ' + p.hand.length + ' cards</span></div>' + tag +
        (p.say ? '<div class="say">' + p.say + '</div>' : "") + '</div>';
    }).join("");
    const me = S.players[0];
    $("meC").className = "me-bar" + (act === 0 ? " turn" : "");
    $("meC").innerHTML = "<b>" + me.name + "</b> · " + me.hand.length + " cards" +
      (act > 0 && left(act) === 0 ? ' · <span class="tag">you try next if wrong</span>' : "") + (me.say ? '<div class="say">' + me.say + '</div>' : "");
    const pips = (k, max, cls) => Array.from({ length: max }, (_, i) => '<i class="' + (i < k ? cls : "") + '"></i>').join("");
    $("pilesC").innerHTML =
      '<div><b>Solved ' + S.solved.length + ' / ' + S.cfg.winAt + '</b><div class="pips">' + pips(S.solved.length, S.cfg.winAt, "ok") + '</div></div>' +
      '<div><b>Unsolved ' + S.unsolved.length + ' / ' + S.cfg.loseAt + '</b><div class="pips">' + pips(S.unsolved.length, S.cfg.loseAt, "no") + '</div></div>' +
      (S.boost ? '<div class="flag">🚀 Team boost ready</div>' : "") + (S.oops ? '<div class="flag">💬 One extra try ready</div>' : "");
    $("probDeckC").querySelector("em").textContent = S.problems.length + " left";
    $("actDeckC").querySelector("em").textContent = S.deck.length + " left";
  }
  function renderHand(newCount) {
    const hand = $("handC"); hand.innerHTML = "";
    const me = S.players[0];
    me.hand.forEach((id, i) => {
      const c = Cards.ccCard("action", A[id]);
      c.dataset.idx = i;
      if (newCount && i >= me.hand.length - newCount) c.classList.add("enter");
      hand.appendChild(c);
    });
    Cards.layoutFan(hand);
  }
  function clearSay() { S.players.forEach(p => p.say = ""); }
  function prompt(msg, buttons) {
    const p = $("promptC"); p.innerHTML = '<span class="msg">' + msg + '</span>';
    return new Promise(res => {
      (buttons || []).forEach(b => {
        const btn = Cards.el("button", "btn " + (b.ghost ? "ghost" : "primary"), b.label);
        btn.onclick = () => { p.innerHTML = ""; res(b.value); };
        p.appendChild(btn);
      });
      if (!buttons || !buttons.length) res();
    });
  }
  function floatText(txt, good) {
    const f = Cards.el("div", "float", txt);
    f.style.color = good ? "#6fe39a" : "#ff8b70"; f.style.left = "47%"; f.style.top = "300px";
    $("tableC").appendChild(f); setTimeout(() => f.remove(), 1400);
  }
  function seatEl(i) { return i === 0 ? $("meC") : $("oppsC").querySelector('[data-seat="' + i + '"]'); }

  /* ---------------- 选牌 ---------------- */
  // 你来选：点手里的一张牌。tutorial 时只接受指定的那张
  function humanPick(msg, only) {
    renderHand();
    const hand = $("handC");
    $("promptC").innerHTML = '<span class="msg">' + msg + '</span>';
    return guard(new Promise(res => {
      [...hand.children].forEach(card => {
        const id = S.players[0].hand[+card.dataset.idx];
        if (only && id === only) card.classList.add("match");
        card.onclick = () => {
          if (only && id !== only) { card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake"); return; }
          $("promptC").innerHTML = ""; res(+card.dataset.idx);
        };
      });
    }));
  }
  // 电脑队友：手里有对的牌时，按 botMistake 的概率「认错」
  function botPick(i, prob, avoid) {
    const h = S.players[i].hand.map((id, k) => ({ id, k })).filter(x => !(avoid || []).includes(x.k));
    if (S.script && S.script[0] && S.script[0].seat === i) return h.find(x => x.id === S.script.shift().card).k;
    const good = h.filter(x => fits(x.id, prob));
    if (good.length && Math.random() >= S.cfg.botMistake) return good[0].k;
    const wrong = h.filter(x => !fits(x.id, prob));
    return (wrong.length ? rnd(wrong) : h[0]).k;
  }

  /* ---------------- 一次尝试：某人打 1 张（团队加油时 2 张） ---------------- */
  async function attempt(i, prob, count, label) {
    const pl = S.players[i];
    const picked = [];
    for (let c = 0; c < count && pl.hand.length > picked.length; c++) {
      let k;
      if (isHuman(i)) {
        const only = S.script && S.script[0] && S.script[0].seat === 0 ? S.script.shift().card : null;
        const msg = (label || "Your turn.") + (count > 1 ? " Team boost: pick card " + (c + 1) + " of 2." : " Click the Action card that solves <b>" + P[prob].name + "</b>.");
        // 第二张：不能重复点同一张
        k = await humanPick(msg, only);
        while (picked.includes(k)) k = await humanPick("Pick a different card.", only);
      } else {
        await sleep(650);
        k = botPick(i, prob, picked);
      }
      picked.push(k);
    }
    const ids = picked.map(k => pl.hand[k]);
    picked.sort((a, b) => b - a).forEach(k => pl.hand.splice(k, 1));
    S.discard.push(...ids);
    ids.forEach(id => { const c = Cards.ccCard("action", A[id]); c.classList.add("reveal"); $("playZoneC").appendChild(c); });
    if (i === 0) renderHand();
    render();
    const good = ids.find(id => fits(id, prob));
    log("<b>" + pl.name + "</b> played " + ids.map(id => A[id].name).join(" + ") + (good ? " ✔" : " ✘"));
    await sleep(500);
    if (good) return true;
    const w = A[ids[0]];
    pl.say = "Oh no!";
    render();
    S.lastWhy = "<b>" + w.name + "</b>: " + w.does.charAt(0).toLowerCase() + w.does.slice(1) + ". It does not fix " + P[prob].name.toLowerCase() + ".";
    return false;
  }

  /* ---------------- 一个回合 ---------------- */
  async function turn(p) {
    S.active = p; clearSay(); render();
    const prob = S.problems.pop();
    const zone = $("playZoneC"); zone.innerHTML = "";
    if (S.mode === "tutorial" && S.onBeforeFlip) await S.onBeforeFlip(p);
    const pc = Cards.ccCard("problem", P[prob]); pc.classList.add("reveal", "big"); zone.appendChild(pc);
    log("<b>" + S.players[p].name + "</b> flipped <b>" + P[prob].name + "</b>");
    render();
    await sleep(700);

    // 团队讨论：每个人说说自己手里有没有能用的牌（说出来不犯规）
    S.players.forEach((pl, i) => {
      if (isHuman(i)) return;
      const g = pl.hand.find(id => fits(id, prob));
      pl.say = g ? "I have " + A[g].name + "!" : rnd(["Nothing for this one.", "Not me…", "Hmm, no."]);
    });
    render();
    if (S.mode === "tutorial" && S.onTalk) await S.onTalk(p, prob);
    await sleep(isHuman(p) ? 200 : 1100);

    // 谁来试：先是当前玩家；打错后按规则轮到下一位
    const order = [{ i: p, n: S.boost ? 2 : 1 }];
    const boosted = S.boost; S.boost = false;
    if (S.cfg.retry === "self") order.push({ i: p, n: 1 });
    else if (S.cfg.retry === "left") order.push({ i: left(p), n: 1 });
    else if (S.cfg.retry === "any") {
      const helper = S.players.findIndex((pl, i) => i !== p && pl.hand.some(id => fits(id, prob)));
      order.push({ i: helper >= 0 ? helper : left(p), n: 1 });
    }
    let ok = false;
    for (let t = 0; t < order.length && !ok; t++) {
      const o = order[t];
      const label = t === 0 ? (boosted ? "Team boost!" : "Your turn.") : (o.i === p ? "One more try." : S.players[p].name + "'s card was wrong. You sit on the left, so you try.");
      ok = await attempt(o.i, prob, o.n, label);
      if (!ok) {
        // 「说清楚」事件：多给一次机会
        if (t === order.length - 1 && S.oops) { S.oops = false; order.push({ i: left(o.i), n: 1 }); log("💬 Talk it out: one extra try"); }
        if (S.mode === "tutorial" && S.onWrong) await S.onWrong(o.i, prob);
        else if (isHuman(o.i) || (t < order.length - 1 && isHuman(order[t + 1].i))) await guard(prompt("Not this one. " + S.lastWhy, [{ label: "Got it", value: 1 }]));
        else { $("promptC").innerHTML = '<span class="msg why">' + S.lastWhy + '</span>'; await sleep(2300); $("promptC").innerHTML = ""; }
        if (t < order.length - 1) S.active = order[t + 1].i, render();
      }
    }
    S.active = p;
    if (ok) { S.solved.push(prob); floatText("Solved!", true); log("✅ <b>" + P[prob].name + "</b> → Solved pile"); }
    else { S.unsolved.push(prob); floatText("Unsolved", false); log("❌ <b>" + P[prob].name + "</b> → Unsolved pile"); }
    pc.classList.add(ok ? "solved" : "failed");
    render();
    if (S.mode === "tutorial" && S.onResult) await S.onResult(ok, prob);
    await sleep(900);
    [...zone.children].forEach(c => Cards.leave(c));
    const before = S.players[0].hand.length;
    refill(); clearSay();
    renderHand(S.players[0].hand.length - before); render();
    S.count++;
    if (S.solved.length >= S.cfg.winAt || S.unsolved.length >= S.cfg.loseAt) return;
    if (S.count % S.cfg.eventEvery === 0 && S.events.length) await eventStep(p);
  }

  /* ---------------- 事件 ---------------- */
  async function eventStep(p) {
    const ev = S.events.pop();
    $("eventC").innerHTML = '<div class="ecard sun"><div class="big-ico">' + ev.icon + '</div><h4>' + ev.name + '</h4><p>' + ev.text + '</p></div>';
    log("⚡ Event: <b>" + ev.name + "</b>");
    if (S.mode === "tutorial" && S.onEvent) await S.onEvent(ev); else await sleep(2400);
    $("eventC").innerHTML = "";
    const n = S.players.length;
    const give = async (i, msg) => isHuman(i) ? await humanPick(msg) : Math.floor(Math.random() * S.players[i].hand.length);
    if (ev.id === "sunny") S.players.forEach(pl => { const c = draw(); if (c) pl.hand.push(c); });
    else if (ev.id === "boost") S.boost = true;
    else if (ev.id === "oops") S.oops = true;
    else if (ev.id === "rainy") {
      const a = p, b = left(p);
      const ka = await give(a, "Rainy day: pick a card to swap with " + S.players[b].name + ".");
      const kb = await give(b, "Rainy day: pick a card to swap with " + S.players[a].name + ".");
      const ca = S.players[a].hand[ka], cb = S.players[b].hand[kb];
      S.players[a].hand[ka] = cb; S.players[b].hand[kb] = ca;
    } else if (ev.id === "wind") {
      const out = [];
      for (let i = 0; i < n; i++) { const k = await give(i, "Strong wind: pick a card to pass to " + S.players[left(i)].name + "."); out[i] = S.players[i].hand.splice(k, 1)[0]; }
      for (let i = 0; i < n; i++) S.players[left(i)].hand.push(out[i]);
    } else if (ev.id === "hero") {
      // 选牌：按「还没出现的问题里，哪种行动牌能解决的最多」
      const ids = [...new Set(S.deck)];
      let pick;
      if (isHuman(p) && ids.length) {
        pick = await guard(prompt("Eco hero: take any Action card from the draw pile.", ids.map(id => ({ label: A[id].icon + " " + A[id].name, value: id, ghost: true }))));
      } else {
        const need = {}; S.problems.forEach(pr => P[pr].match.forEach(a => need[a] = (need[a] || 0) + 1));
        pick = ids.sort((x, y) => (need[y] || 0) - (need[x] || 0))[0];
      }
      if (pick) { S.players[p].hand.push(take(pick)); shuffle(S.deck); log(S.players[p].name + " took " + A[pick].name); }
    }
    renderHand(); render();
  }

  /* ---------------- 主循环 ---------------- */
  async function loop() {
    try {
      let p = S.first;
      while (S.solved.length < S.cfg.winAt && S.unsolved.length < S.cfg.loseAt && S.problems.length) {
        await turn(p);
        p = left(p);
      }
      finish();
    } catch (e) { if (e !== STOP) throw e; }
  }

  function finish() {
    const win = S.solved.length >= S.cfg.winAt;
    S.active = -1; S.ended = true; render(); coach.hide();
    log("<b>Game over.</b> " + (win ? "The crew wins!" : "The crew loses this time."));
    const ov = $("startC");
    let html;
    if (win) {
      const ms = shuffle(R.missions.slice());
      html = '<h3>The crew wins! 🎉</h3><p>' + S.solved.length + ' Problems solved. Everyone takes a Home mission for this week:</p>' +
        '<div class="missions">' + S.players.map((pl, i) => '<div class="mission"><span>' + ms[i % ms.length].icon + '</span><b>' + pl.name + '</b>' + ms[i % ms.length].text + '</div>').join("") + '</div>' +
        (R.missionsDraft ? '<p class="tiny">Draft missions. The team will write the final eight.</p>' : "");
    } else {
      html = '<h3>' + S.unsolved.length + ' Problems got away</h3><p>Read the Match Guide together and play again.</p>' +
        '<table class="guide">' + R.problems.map(pr => '<tr><td>' + pr.icon + ' ' + pr.name + '</td><td>' + pr.match.map(a => A[a].icon + " " + A[a].name).join(", ") + '</td></tr>').join("") + '</table>';
    }
    ov.innerHTML = '<div class="panel result">' + html + '<p class="tiny">Rules: ' + (window.labVersion ? labVersion("C") : R.version) + '</p>' +
      '<div class="row-btns"><button class="btn primary" data-go="play">Play again</button><button class="btn ghost" data-go="tutorial">Guided first game</button><button class="btn ghost" data-go="demo">Watch a demo</button></div></div>';
    ov.classList.remove("hidden");
    wireButtons(ov);
    if (S.mode === "demo") { const run = S.run; setTimeout(() => { if (S && S.run === run && visible()) start("demo"); }, 5000); }
  }

  /* ---------------- 开局 ---------------- */
  function start(mode, nPlayers) {
    $("logC").querySelector("ol").innerHTML = "";
    $("promptC").innerHTML = ""; $("eventC").innerHTML = ""; $("playZoneC").innerHTML = "";
    coach && coach.hide();
    const sel = $("nC");
    const n = mode === "tutorial" ? 3 : (nPlayers || (mode === "play" && sel ? +sel.value : 4));
    const cfg = { handSize: R.handSize, winAt: R.winAt, loseAt: R.loseAt, retry: R.retry, eventEvery: R.eventEvery, botMistake: R.botMistake, copies: R.copies };
    if (mode === "tutorial") Object.assign(cfg, { handSize: 4, winAt: 8, loseAt: 5, retry: "left", eventEvery: 3 });
    S = { run: Math.random(), mode, cfg, active: -1, count: 0, solved: [], unsolved: [], discard: [], boost: false, oops: false,
      deck: shuffle(R.actions.flatMap(a => Array(cfg.copies).fill(a.id))),
      problems: shuffle(R.problems.map(p => p.id)),
      events: shuffle(R.events.slice()),
      players: Array.from({ length: n }, (_, i) => ({ name: i === 0 && mode === "demo" ? "Sam" : NAMES[i], hand: [], say: "" })),
      first: 0 };
    if (mode === "tutorial") Tutorial.setup(S, { take, P, A, coach, render, renderHand, shuffle });
    else refill();
    $("tableC").classList.toggle("demo", mode === "demo");
    $("demoBarC").classList.toggle("hidden", mode !== "demo");
    $("startC").classList.add("hidden");
    log("New game · " + mode + " · rules " + (window.labVersion ? labVersion("C") : R.version) + " · " + n + " players");
    renderHand(); render(); loop();
  }

  /* 新手引导的脚本：固定的牌序 + 教练在关键时刻说话 */
  const Tutorial = {
    setup(S, k) {
      const hands = [["bike", "tap", "plate", "share"], ["metro", "recycle", "fruit", "lights"], ["lights", "plate", "recycle", "sides"]];
      S.players.forEach((pl, i) => pl.hand = hands[i].map(k.take));
      // 另外两张「关水龙头」放到牌堆最底下，免得 Theo 补牌时摸到，说「我有」却打错
      S.deck = S.deck.filter(x => x === "tap").concat(S.deck.filter(x => x !== "tap"));
      S.problems = shuffle(S.problems.filter(x => !["air", "traffic", "water"].includes(x))).concat(["water", "traffic", "air"]);
      S.events = shuffle(S.events.filter(e => e.id !== "sunny")).concat(R.events.filter(e => e.id === "sunny"));
      S.script = [{ seat: 0, card: "bike" }, { seat: 1, card: "metro" }, { seat: 2, card: "lights" }, { seat: 0, card: "tap" }];
      const c = coach, step = n => n + " / 9";
      S.onBeforeFlip = async p => {
        if (S.count === 0) await c.say("Welcome to the crew! In this game <b>everyone is on the same team</b>. Solve <b>8 Problems</b> before <b>5</b> slip away.", { target: $("pilesC"), step: step(1) });
      };
      S.onTalk = async (p, prob) => {
        if (S.count === 0) {
          await c.say("This red card is a <b>Problem</b>: Dirty air. Read it out loud.", { target: $("playZoneC"), step: step(2) });
          await c.say("Before anyone plays, the team talks. Lina has Take the metro, but it is <b>your</b> turn, so you play from your own hand.", { target: $("oppsC"), step: step(3) });
          await c.say("Which of your cards cleans the air? Cars make smoke, legs don’t. Click <b>Walk or bike</b>.", { next: false, step: step(4) });
        } else if (S.count === 1) await c.say("Now it is Lina’s turn: she is on your left.", { target: seatEl(1), step: step(6) });
      };
      S.onResult = async (ok, prob) => {
        if (S.count === 0) await c.say("Right card! The Problem goes to the <b>Solved</b> pile. Then everyone draws back up to 4 cards.", { target: $("pilesC"), step: step(5) });
        if (S.count === 2) await c.say("Solved together. That is the whole idea: one wrong card is not the end.", { target: $("pilesC"), step: step(8) });
      };
      S.onWrong = async (i, prob) => {
        await c.say("Wrong card. Read why: " + S.lastWhy + "<br>When a card is wrong, <b>the player on the left gets one try</b>. Theo’s left is you!", { target: $("playZoneC"), step: step(7) });
        await c.say("Wasted water needs <b>Close the tap</b>. Click it.", { next: false });
      };
      S.onEvent = async ev => {
        await c.say("Every 3 Problems, flip an <b>Event</b> card. " + ev.name + ": " + ev.text, { target: $("eventC"), step: step(9) });
        await c.say("That’s everything. Keep going as a team. The Match Guide is in the rules if you get stuck.", { label: "Play on" });
        c.hide();
        S.mode = "play"; S.onBeforeFlip = S.onTalk = S.onResult = S.onWrong = S.onEvent = null; S.script = null;
      };
    }
  };

  /* ---------------- 按钮与自动演示 ---------------- */
  function visible() {
    const t = $("tableC"); if (t.classList.contains("hidden")) return false;
    const r = t.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
  }
  function wireButtons(root) {
    root.querySelectorAll("[data-go]").forEach(b => b.onclick = () => {
      const go = b.dataset.go;
      if (go === "setup") { showSetup(); return; }
      start(go);
    });
  }
  function showSetup() {
    const ov = $("startC");
    ov.innerHTML = '<div class="panel"><h3>Climate Crew</h3><p>Everyone plays on the same team. Flip a Problem, talk, play the Action card that solves it. Solve ' + R.winAt + ' before ' + R.loseAt + ' get away.</p>' +
      '<label>Players <select id="nC"><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option></select></label>' +
      '<p class="tiny">You sit in seat 1. The computer plays your teammates.</p>' +
      '<div class="row-btns"><button class="btn primary" data-go="play">Start game</button><button class="btn ghost" data-go="tutorial">Guided first game</button></div></div>';
    ov.classList.remove("hidden");
    wireButtons(ov);
    if (S) { S.run = Math.random(); S.setup = true; }   // 停掉背后的演示
  }
  function init() {
    coach = Coach($("tableC"));
    Cards.attachHover($("handC"));
    $("logC").querySelector(".log-toggle").onclick = () => $("logC").classList.toggle("open");
    wireButtons($("demoBarC"));
    // 实验室默认：滚到这里时自动开始演示（用户一点按钮就停）
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) autoDemo(); }, { threshold: .25 });
    io.observe($("tableC"));
  }
  // 没有在玩、也没有打开设置面板时，自动放演示
  function autoDemo() { if (!S || (S.ended && S.mode === "demo")) start("demo"); }
  return { init, start, showSetup, autoDemo };
})();
