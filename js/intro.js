/* =====================================================================
   第 2 页：一条线把左右交替的段落串起来（v2.3 的原版 SVG 线，v3.2 恢复）
   线在段落之间的空白处左右摆动，随滚动一点点画出来，一个发光的筹码沿线前进
   v3.2 的改动：开场句挪到了首屏，所以线从第 2 页顶端开始；手机单栏时贴左边缘走，不压文字；
   另外把「内容滚进视野时变清楚」（.reveal → .in）也放在这里
   ===================================================================== */
(function () {
  const intro = document.getElementById("intro");
  const svg = document.getElementById("trail");
  const base = document.getElementById("trailPath"), draw = document.getElementById("trailDraw"), token = document.getElementById("trailToken");
  let len = 0;

  function build() {
    const box = intro.getBoundingClientRect(), top = box.top + scrollY;
    const W = box.width, mid = W / 2;
    const small = innerWidth <= 860;
    const rows = [...intro.querySelectorAll(".row")];
    const voices = intro.querySelector(".voices").getBoundingClientRect();
    const pts = [[mid, 40]];
    rows.forEach((r, i) => {
      const b = r.getBoundingClientRect(), y0 = b.top + scrollY - top, y1 = b.bottom + scrollY - top;
      const t = r.querySelector(".row-text").getBoundingClientRect(), m = r.querySelector(".row-media").getBoundingClientRect();
      if (small) {                                                                         // 手机单栏：贴左边缘
        pts.push([12, y0 - 20]); pts.push([12, y1 + 20]); return;
      }
      const gx = (r.dataset.side === "left" ? (t.right + m.left) / 2 : (m.right + t.left) / 2) - box.left;   // 两栏之间的空隙
      pts.push([gx, y0 - 30]); pts.push([gx, y1 + 30]);                                  // 竖直穿过空隙，不压文字
      pts.push([i % 2 ? W * .88 : W * .12, y1 + 115]);                                    // 在两段之间摆向一侧
    });
    pts.push([mid, voices.top + scrollY - top - 10]);
    // Catmull-Rom 曲线：让线平滑地穿过每个点
    let d = "M" + pts[0][0] + "," + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += " C" + c1 + " " + c2 + " " + p2;
    }
    svg.setAttribute("viewBox", "0 0 " + W + " " + box.height);
    base.setAttribute("d", d); draw.setAttribute("d", d);
    len = draw.getTotalLength();
    draw.style.strokeDasharray = len; draw.style.strokeDashoffset = len;
    y0 = pts[0][1]; y1 = pts[pts.length - 1][1];
    update(true);
  }
  /* 匀速版：滚动进度（0→1）按比例换成路径长度（0→全长）。
     旧版按「屏幕高度对应路径上的 y」去找长度，线横着走的那段 y 几乎不变，
     滚一点点就要画完一大段，看起来像「一下子抽出去」。
     现在每滚 1 像素，线就前进同样的长度；再用缓动（每帧追上 15% 的差距）让它更顺。 */
  let y0 = 0, y1 = 1, shown = 0, target = 0, raf = 0;
  function update(snap) {
    if (!len) return;
    const box = intro.getBoundingClientRect();
    const y = innerHeight * .62 - box.top;              // 屏幕 62% 高度处，相对第 2 页顶端的位置
    const prog = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
    target = prog * len;
    if (snap === true) { shown = target; paint(); return; }
    if (!raf) raf = requestAnimationFrame(step);
  }
  function step() {
    raf = 0;
    shown += (target - shown) * .15;
    if (Math.abs(target - shown) < .5) shown = target; else raf = requestAnimationFrame(step);
    paint();
  }
  function paint() {
    draw.style.strokeDashoffset = len - shown;
    const p = draw.getPointAtLength(shown);
    token.setAttribute("cx", p.x); token.setAttribute("cy", p.y);
    token.style.opacity = shown > 2 ? 1 : 0;
  }
  // 内容滚进视野（到屏幕 80% 高度）时变清楚
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -20% 0px" });
  document.querySelectorAll(".reveal, .reveal-soft").forEach(el => reduce ? el.classList.add("in") : io.observe(el));

  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", build);
  addEventListener("load", build);
  [...intro.querySelectorAll("img")].forEach(i => i.addEventListener("load", build));
  setTimeout(build, 300);
})();
