/* =====================================================================
   新手引导的「教练气泡」：两个版本共用
   coach.say(文字, { target: 要高亮的元素, next: 是否显示「下一步」按钮 })
   → 返回一个 Promise，玩家点「下一步」才继续；next=false 时立刻返回（等玩家去点牌）
   ===================================================================== */
window.Coach = function (table) {
  const box = document.createElement("div");
  box.className = "coach hidden";
  box.setAttribute("role", "status");
  table.appendChild(box);
  let lit = null;

  function focus(el) {
    if (lit) lit.classList.remove("coach-focus");
    lit = el || null;
    if (lit) lit.classList.add("coach-focus");
  }
  function say(html, o) {
    o = o || {};
    focus(o.target);
    box.classList.remove("hidden");
    box.innerHTML = '<p>' + html + '</p>' + (o.step ? '<span class="coach-step">' + o.step + '</span>' : "");
    if (o.next === false) return Promise.resolve();
    return new Promise(res => {
      const b = document.createElement("button");
      b.className = "btn primary"; b.type = "button"; b.textContent = o.label || "Next";
      b.onclick = () => { focus(null); box.classList.add("hidden"); box.innerHTML = ""; res(); };
      box.appendChild(b);
      b.focus({ preventScroll: true });
    });
  }
  function hide() { focus(null); box.classList.add("hidden"); box.innerHTML = ""; }
  return { say, hide, focus };
};
