/* =====================================================================
   卡牌画面：把一条卡牌数据变成一张看得见的牌；把手牌排成扇形
   两套规则共用这个文件
   ===================================================================== */
window.Cards = (function () {

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /* Version C 的四种牌：问题（红）、行动（绿）、事件（黄）、家庭任务（蓝） */
  const KIND = { problem: ["cc-problem", "Problem"], action: ["cc-action", "Action"], event: ["cc-event", "Event"], mission: ["cc-mission", "Home mission"] };
  function ccCard(kind, d) {
    const k = KIND[kind];
    const c = el("div", "card " + k[0]);
    c.innerHTML =
      '<div class="frame"></div>' +
      '<div class="ctype"><span>' + k[1] + '</span></div>' +
      '<div class="art"><span>' + d.icon + '</span></div>' +
      '<div class="title">' + (d.name || "") + '</div>' +
      '<div class="desc">' + (kind === "problem" ? d.text : kind === "action" ? d.does + "." : d.text) + '</div>';
    c.dataset.id = d.id || "";
    return c;
  }

  /* Version B 的设施牌 */
  const CLS = { "High emission": "f-high", "Economy": "f-eco", "Clean": "f-clean", "Governance": "f-gov", "Adaptation": "f-adapt" };
  function facilityCard(f) {
    const c = el("div", "card " + (CLS[f.cls] || "f-eco"));
    if (f.cost >= 4) c.classList.add("important");
    let shield = "";
    if (f.shields) shield = Object.keys(f.shields).map(k => "🛡 " + k).join(" · ");
    if (f.recycle) shield = "♻ −" + f.recycle + " token / round";
    c.innerHTML =
      '<div class="frame"></div>' +
      '<div class="ctype"><span>' + f.cls + '</span></div>' +
      '<div class="art"><span>' + f.icon + '</span></div>' +
      '<div class="title">' + f.name + '</div>' +
      '<div class="desc">' + f.fact + (shield ? "<br><b>" + shield + "</b>" : "") + '</div>' +
      '<div class="stats"><i>⭐+' + f.pro + '</i><i>🪙+' + f.gold + '</i><i>💨' + f.emit + '</i></div>' +
      '<div class="pts" title="Cost">' + f.cost + '</div>';
    c.dataset.id = f.id;
    return c;
  }

  /* 扇形排列：牌越多，角度越小、叠得越紧（参考《月圆之夜》持牌）
     每张牌分两层：外层 .card 只负责「站位」和「接住鼠标」，永远不动；
     里层 .card-face 才是看得见的牌面，悬停时只有它会抬起、放大、倾斜。
     这样鼠标下面的感应区域不会跟着牌跑掉，就不会出现「抬起→鼠标落空→落下→又抬起」的抽搐。 */
  function wrap(c) {
    if (c.firstElementChild && c.firstElementChild.classList.contains("card-face")) return;
    const inner = el("div", "card-face");
    while (c.firstChild) inner.appendChild(c.firstChild);
    c.appendChild(inner);
  }
  function layoutFan(hand) {
    const cards = [...hand.children];
    const n = cards.length;
    const spread = Math.min(9, 46 / Math.max(n, 1));      // 每张之间的角度
    const overlap = n > 6 ? -14 - (n - 6) * 6 : -14;      // 牌多时更重叠
    cards.forEach((c, i) => {
      wrap(c);
      const off = i - (n - 1) / 2;
      const rot = off * spread;
      const lift = Math.abs(off) * Math.abs(off) * 2.2;  // 两边略低，形成弧线
      c.style.margin = "0 " + overlap / 2 + "px";
      c.dataset.rot = rot;
      c.style.transform = "translateY(" + lift + "px) rotate(" + rot + "deg)";
      c.style.zIndex = 10 + i;
    });
  }

  /* 悬停放大 + 跟随鼠标的立体倾斜：只动里层 */
  function attachHover(hand) {
    let cur = null;
    function drop(k) { k.classList.remove("lift"); const inner = k.firstElementChild; if (inner) inner.style.transform = ""; }
    hand.addEventListener("mousemove", e => {
      const c = e.target.closest(".card");
      if (cur && cur !== c) drop(cur);
      cur = c;
      if (!c || !c.firstElementChild) return;
      const r = c.getBoundingClientRect();                 // 外层不动，所以这个矩形是稳定的
      const dx = Math.max(-.5, Math.min(.5, (e.clientX - r.left) / r.width - .5));
      const dy = Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5));
      c.classList.add("lift");
      c.firstElementChild.style.transform = "perspective(900px) translateY(-120px) rotate(" + (-c.dataset.rot || 0) + "deg) scale(1.55) rotateY(" + dx * 14 + "deg) rotateX(" + -dy * 14 + "deg)";
    });
    hand.addEventListener("mouseleave", () => { if (cur) drop(cur); cur = null; });
  }

  /* 牌离场：先淡出再删除 */
  function leave(card, cb) {
    card.classList.add("leave");
    setTimeout(() => { card.remove(); cb && cb(); }, 600);
  }

  return { el, ccCard, facilityCard, layoutFan, attachHover, leave };
})();
