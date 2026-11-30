/* =====================================================================
   Logo：「CLIMATE CREW」每个字母都是一座建筑或一个气候元素
   C 太阳 · L 高楼 · I 烟囱 · M 两个屋顶 · A 房子 · T 风车 · E 公寓楼
   C 叶子 · R 楼房 · E 公寓楼 · W 海浪
   全部用 SVG 画；窗户会一盏盏亮起，烟囱冒烟，风车转动
   ===================================================================== */
(function () {
  const svg = document.getElementById("logo");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const CREAM = "#FBF4E4", SUN = "#FFC21A", LEAF = "#5CC48A", SEA = "#7CC4F2";
  let x = 0, winIndex = 0;
  const GAP = 16, Y0 = 18;          // 字母间距；整体往下留出烟和风车的空间

  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e); return e;
  };

  // 发光滤镜：先模糊一份，再把原图叠在上面
  const defs = el("defs", {});
  const f = el("filter", { id: "glow", x: "-30%", y: "-30%", width: "160%", height: "160%" }, defs);
  el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "5", result: "b" }, f);
  const m = el("feMerge", {}, f);
  el("feMergeNode", { in: "b" }, m); el("feMergeNode", { in: "SourceGraphic" }, m);
  const fw = el("filter", { id: "winGlow", x: "-100%", y: "-100%", width: "300%", height: "300%" }, defs);
  el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "2.5", result: "b" }, fw);
  const m2 = el("feMerge", {}, fw);
  el("feMergeNode", { in: "b" }, m2); el("feMergeNode", { in: "SourceGraphic" }, m2);

  const root = el("g", { filter: "url(#glow)" });
  let gi = 0;
  function glyph(width, draw) {
    const g = el("g", { transform: "translate(" + x + "," + Y0 + ")", class: "glyph" }, root);
    // 里面再包一层 .rise：新风格（look-next.css）用它做「从地面盖起来」的动画；v2.2 样式下它什么都不做
    const inner = el("g", { class: "rise", style: "--i:" + gi++ }, g);
    draw(inner);
    x += width + GAP;
  }
  // 一扇窗：默认暗，按顺序亮起（动画延迟写在 style 里）
  function win(g, wx, wy, w, h) {
    const r = el("rect", { x: wx, y: wy, width: w || 9, height: h || 9, rx: 1.5, fill: SUN, class: "win", filter: "url(#winGlow)" }, g);
    r.style.animationDelay = (0.25 + winIndex++ * 0.13) + "s";
  }

  // C · 升起的太阳
  glyph(84, g => {
    el("path", { d: "M74,20 A42,42 0 1 0 74,80", fill: "none", stroke: SUN, "stroke-width": 22, "stroke-linecap": "round" }, g);
    [[-30, 12], [-55, 28], [-62, 52]].forEach(([dx, dy], i) => {
      const r = el("line", { x1: 42 + dx * .2, y1: 50, x2: 42, y2: 50, stroke: SUN, "stroke-width": 0 }, g);
    });
  });
  // L · 高楼
  glyph(62, g => {
    el("rect", { x: 0, y: 0, width: 26, height: 100, rx: 3, fill: CREAM }, g);
    el("rect", { x: 0, y: 78, width: 62, height: 22, rx: 3, fill: CREAM }, g);
    el("rect", { x: 9, y: -12, width: 8, height: 14, fill: CREAM }, g);        // 天线
    [10, 28, 46, 64].forEach(y => win(g, 8.5, y));
    [33, 47].forEach(xx => win(g, xx, 84.5, 8, 8));
  });
  // I · 烟囱（会冒烟）
  glyph(30, g => {
    el("rect", { x: 3, y: 22, width: 24, height: 78, rx: 2, fill: CREAM }, g);
    el("rect", { x: 0, y: 16, width: 30, height: 10, rx: 2, fill: CREAM }, g);
    for (let i = 0; i < 3; i++) {
      const c = el("circle", { cx: 15, cy: 6, r: 6 + i * 2, fill: "#B9B4A8", opacity: .0, class: "smoke" }, g);
      c.style.animationDelay = (i * 1.1) + "s";
    }
    win(g, 10.5, 50, 9, 12);
  });
  // M · 两个屋顶
  glyph(108, g => {
    el("path", { d: "M0,100 V30 L30,4 L54,27 L78,4 L108,30 V100 H84 V44 L78,38 L54,61 L30,38 L24,44 V100 Z", fill: CREAM, "stroke-linejoin": "round" }, g);
    win(g, 7.5, 56); win(g, 7.5, 76); win(g, 91.5, 56); win(g, 91.5, 76);
  });
  // A · 房子
  glyph(86, g => {
    el("path", { d: "M0,100 L43,0 L86,100 H62 L55,82 H31 L24,100 Z M37,64 H49 L43,46 Z", fill: CREAM, "fill-rule": "evenodd" }, g);
    win(g, 39, 22, 8, 8);
  });
  // T · 风车（叶片会转）
  glyph(78, g => {
    el("rect", { x: 0, y: 10, width: 78, height: 22, rx: 4, fill: CREAM }, g);
    el("path", { d: "M27,30 H51 L48,100 H30 Z", fill: CREAM }, g);
    const rotor = el("g", { class: "rotor", transform: "translate(39,4)" }, g);
    for (let i = 0; i < 3; i++) el("path", { d: "M0,0 C4,-8 4,-22 0,-30 C-3,-22 -3,-8 0,0 Z", fill: LEAF, transform: "rotate(" + i * 120 + ")" }, rotor);
    el("circle", { cx: 0, cy: 0, r: 4, fill: SUN }, rotor);
  });
  // E · 公寓楼
  const E = g => {
    el("path", { d: "M0,0 H68 V22 H28 V39 H60 V61 H28 V78 H68 V100 H0 Z", fill: CREAM }, g);
    [8, 30, 52, 74].forEach(y => win(g, 9.5, y + 2));
    win(g, 46, 7, 8, 8); win(g, 46, 85, 8, 8);
  };
  glyph(68, E);

  x += 34;   // 两个单词之间的空隙

  // C · 叶子
  glyph(84, g => {
    el("path", { d: "M74,20 A42,42 0 1 0 74,80", fill: "none", stroke: LEAF, "stroke-width": 22, "stroke-linecap": "round" }, g);
    el("path", { d: "M70,22 C86,4 104,6 108,-6 C110,14 96,30 74,26 Z", fill: LEAF }, g);
    el("path", { d: "M24,50 C30,40 40,34 50,32", fill: "none", stroke: "#2F7D52", "stroke-width": 3, "stroke-linecap": "round", opacity: .0 }, g);
  });
  x += 10;
  // R · 楼房
  glyph(80, g => {
    el("path", { d: "M0,0 H50 A28,28 0 0 1 50,56 H26 V100 H0 Z M26,20 V36 H46 A8,8 0 0 0 46,20 Z", fill: CREAM, "fill-rule": "evenodd" }, g);
    el("path", { d: "M36,56 H62 L80,100 H54 Z", fill: CREAM }, g);
    win(g, 9, 62); win(g, 9, 80);
  });
  // E
  glyph(68, E);
  // W · 海浪
  glyph(110, g => {
    el("path", { d: "M10,8 L30,90 L55,34 L80,90 L100,8", fill: "none", stroke: SEA, "stroke-width": 22, "stroke-linecap": "round", "stroke-linejoin": "round" }, g);
    el("path", { d: "M-4,104 C10,96 20,96 32,104 S54,112 66,104 S88,96 100,104 S114,110 120,104", fill: "none", stroke: SEA, "stroke-width": 5, "stroke-linecap": "round", class: "wave" }, g);
  });

  svg.setAttribute("viewBox", "-8 -10 " + (x - GAP + 22) + " 150");

  // 首屏末尾浮现的那个 Logo：直接复制一份上面画好的 SVG（去掉 id，避免同一页出现两个 id="logo"）
  const slot = document.querySelector(".emerge-logo");
  if (slot) { const copy = svg.cloneNode(true); copy.removeAttribute("id"); slot.appendChild(copy); }
})();
