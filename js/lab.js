/* =====================================================================
   第 4 页：实验室
   滑杆直接改 rules-c.js / rules-b.js 里的数字；下一局开始时生效
   Version C 还多一个按钮：用同一套规则让电脑在后台连打几千局，算出胜率（和 sim/sim_c.py 是同一个模型）
   每局的日志和结算里会写明「用的是哪个规则版本 + 改了什么」
   ===================================================================== */
(function () {
  const C = window.RULES_C, B = window.RULES_B;
  const coal = B.facilities.find(f => f.id === "coal");
  B.tokenPenalty = 0;
  // 每个滑杆：名字、范围、读值、写值
  const KNOBS = {
    C: [
      { id: "hand", label: "Hand size", min: 2, max: 6, get: () => C.handSize, set: v => C.handSize = v },
      { id: "win", label: "Solved to win", min: 4, max: 10, get: () => C.winAt, set: v => C.winAt = v },
      { id: "lose", label: "Unsolved to lose", min: 2, max: 8, get: () => C.loseAt, set: v => C.loseAt = v },
      { id: "retry", label: "Second try by", min: 0, max: 3, names: ["nobody", "same player", "left teammate", "any teammate"],
        get: () => ["none", "self", "left", "any"].indexOf(C.retry), set: v => C.retry = ["none", "self", "left", "any"][v] },
      { id: "ev", label: "Event every … Problems", min: 1, max: 6, get: () => C.eventEvery, set: v => C.eventEvery = v },
      { id: "miss", label: "Kids’ mistakes (%)", min: 0, max: 50, step: 5, get: () => Math.round(C.botMistake * 100), set: v => C.botMistake = v / 100 }
    ],
    B: [
      { id: "coalCost", label: "Coal Plant cost", min: 1, max: 6, get: () => coal.cost, set: v => coal.cost = v },
      { id: "coalSmoke", label: "Coal Plant smoke", min: 0, max: 4, get: () => coal.emit, set: v => coal.emit = v },
      { id: "tokenPen", label: "End penalty per smoke token", min: 0, max: 2, get: () => B.tokenPenalty, set: v => B.tokenPenalty = v },
      { id: "yellow", label: "Yellow-zone penalty", min: 0, max: 6, get: () => B.zones[1].endPenalty, set: v => B.zones[1].endPenalty = v },
      { id: "red", label: "Red-zone penalty", min: 0, max: 10, get: () => B.zones[2].endPenalty, set: v => B.zones[2].endPenalty = v },
      { id: "rounds", label: "Rounds", min: 4, max: 12, get: () => B.rounds, set: v => B.rounds = v }
    ]
  };
  const DEFAULTS = {}; ["C", "B"].forEach(k => { DEFAULTS[k] = {}; KNOBS[k].forEach(n => DEFAULTS[k][n.id] = n.get()); });

  // 版本说明：基础版本 + 改动
  // 只告诉玩家「标准规则」还是「改过的规则」，不再显示内部版本号（C-draft-1.1 这类）
  window.labVersion = function (k) {
    const changed = KNOBS[k].filter(n => n.get() !== DEFAULTS[k][n.id]).map(n => n.label + " " + show(n, DEFAULTS[k][n.id]) + "→" + show(n, n.get()));
    return changed.length ? "your changes (" + changed.join(", ") + ")" : "standard";
  };

  const show = (n, v) => n.names ? n.names[v] : v;
  function render(k) {
    const box = document.getElementById("knobs" + k);
    box.innerHTML = KNOBS[k].map(n =>
      '<label class="knob">' + n.label + ' <input type="range" min="' + n.min + '" max="' + n.max + '" step="' + (n.step || 1) + '" value="' + n.get() + '" data-id="' + n.id + '"><output>' + show(n, n.get()) + '</output></label>').join("") +
      '<button class="k-reset" type="button">Reset</button>' + (k === "C" ? '<button class="k-sim" type="button">Simulate 2,000 games</button><div class="k-out" id="simOutC"></div>' : "") +
      '<span class="k-ver">Rules in the next game: ' + labVersion(k) + '</span>';
    box.querySelectorAll("input").forEach(inp => inp.addEventListener("input", () => {
      const n = KNOBS[k].find(x => x.id === inp.dataset.id);
      n.set(+inp.value); inp.nextElementSibling.textContent = show(n, +inp.value);
      box.querySelector(".k-ver").textContent = "Rules in the next game: " + labVersion(k);
    }));
    box.querySelector(".k-reset").onclick = () => { KNOBS[k].forEach(n => n.set(DEFAULTS[k][n.id])); render(k); };
    const sim = box.querySelector(".k-sim");
    if (sim) sim.onclick = () => simulateC(box.querySelector(".k-out"));
  }

  /* ---------- Version C 快速模拟：2/3/4/6 人各 2,000 局 ----------
     电脑玩家：手里有对的牌就打（但按「孩子出错率」偶尔认错）；没有就随便打一张。
     事件里「晴天」「加油」「说清楚」「环保英雄」会算进去；「下雨」「刮风」只是换牌，不影响胜率，省略。 */
  function simGame(n, cfg) {
    const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const M = Object.fromEntries(C.problems.map(p => [p.id, p.match]));
    let deck = sh(C.actions.flatMap(a => [a.id, a.id, a.id])), disc = [];
    const draw = () => { if (!deck.length) { deck = sh(disc); disc = []; } return deck.pop(); };
    const hands = Array.from({ length: n }, () => []);
    const fill = () => hands.forEach(h => { while (h.length < cfg.handSize && (deck.length || disc.length)) h.push(draw()); });
    fill();
    const probs = sh(C.problems.map(p => p.id)), evs = sh(C.events.map(e => e.id));
    let ok = 0, bad = 0, t = 0, p = 0, boost = false, oops = false;
    while (ok < cfg.winAt && bad < cfg.loseAt && probs.length) {
      const pr = probs.pop(), good = M[pr];
      const order = [p]; if (boost) order.push(p); boost = false;
      if (cfg.retry === "self") order.push(p); else if (cfg.retry === "left") order.push((p + 1) % n);
      else if (cfg.retry === "any") { const k = hands.findIndex((h, i) => i !== p && h.some(c => good.includes(c))); order.push(k >= 0 ? k : (p + 1) % n); }
      let solved = false;
      for (let a = 0; a < order.length && !solved; a++) {
        const h = hands[order[a]]; if (!h.length) continue;
        const g = h.filter(c => good.includes(c));
        let card;
        if (g.length && Math.random() >= cfg.botMistake) card = g[0];
        else { const w = h.filter(c => !good.includes(c)); card = w.length ? w[Math.floor(Math.random() * w.length)] : h[0]; }
        h.splice(h.indexOf(card), 1); disc.push(card);
        solved = good.includes(card);
        if (!solved && a === order.length - 1 && oops) { oops = false; order.push((order[a] + 1) % n); }
      }
      solved ? ok++ : bad++;
      fill(); t++;
      if (t % cfg.eventEvery === 0 && evs.length && ok < cfg.winAt && bad < cfg.loseAt) {
        const e = evs.pop();
        if (e === "sunny") hands.forEach(h => (deck.length || disc.length) && h.push(draw()));
        else if (e === "boost") boost = true; else if (e === "oops") oops = true;
        else if (e === "hero") { const need = {}; probs.forEach(q => M[q].forEach(c => need[c] = (need[c] || 0) + 1));
          const best = Object.keys(need).sort((x, y) => need[y] - need[x]).find(c => deck.includes(c)); if (best) { deck.splice(deck.indexOf(best), 1); hands[p].push(best); } }
      }
      p = (p + 1) % n;
    }
    return [ok >= cfg.winAt, t];
  }
  function simulateC(out) {
    const cfg = { handSize: C.handSize, winAt: C.winAt, loseAt: C.loseAt, retry: C.retry, eventEvery: C.eventEvery, botMistake: C.botMistake };
    out.innerHTML = "Simulating…";
    setTimeout(() => {
      const N = 2000;
      const rows = [2, 3, 4, 6].map(n => { let w = 0, t = 0; for (let i = 0; i < N; i++) { const r = simGame(n, cfg); w += r[0]; t += r[1]; } return [n, w / N, t / N]; });
      out.innerHTML = rows.map(([n, w, t]) => '<div class="sim-row"><span>' + n + ' players</span><i style="--w:' + (w * 100).toFixed(1) + '%"></i><b>' + Math.round(w * 100) + '% wins</b><em>' + t.toFixed(1) + ' Problems</em></div>').join("") +
        '<p class="tiny">Each row: ' + N.toLocaleString("en") + ' games played by the computer with these rules. Target: 60–75% wins, the same for every table size.</p>';
    }, 30);
  }
  render("C"); render("B");

  GameC.init();
  GameB.init();

  // 分享按钮
  const share = document.getElementById("shareBtn");
  share.onclick = async () => {
    const url = location.href.split("#")[0];
    try { await navigator.clipboard.writeText(url); share.textContent = "Link copied"; }
    catch (e) { share.textContent = url; }
  };
})();
