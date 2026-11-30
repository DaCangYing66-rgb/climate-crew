/* =====================================================================
   首屏
   1. 后景：夜晚的风格化 3D 城市，从中心向外一栋栋长出来，窗户亮灯
   2. 中景：金币、黑色排放筹码、小卡牌、叶子从城市中心向四周飞散（2D 画布）
   3. 前景：第一视角的五张扇形手牌，每张都是一个跳转链接
   ===================================================================== */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hero = document.querySelector(".hero");
  const origin = { x: innerWidth / 2, y: innerHeight * .5 };   // 城市中心在屏幕上的位置，给光线和粒子用

  /* ---------------- 1. 3D 城市 ---------------- */
  (function city() {
    const T = THREE, canvas = document.getElementById("heroCity");
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    const scene = new T.Scene();
    scene.fog = new T.Fog(0x161a2e, 40, 80);
    const cam = new T.PerspectiveCamera(30, 1, .1, 200);

    scene.add(new T.HemisphereLight(0x8fa6ff, 0x1a1420, .55));
    const moon = new T.DirectionalLight(0xb9c6ff, .55); moon.position.set(-12, 18, 8); moon.castShadow = true;
    Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); moon.shadow.mapSize.set(2048, 2048);
    scene.add(moon);
    const warm = new T.PointLight(0xffb347, 2.4, 26, 1.5); warm.position.set(0, 3.5, 0); scene.add(warm);

    const world = new T.Group(); world.scale.setScalar(.8); scene.add(world);   // 整座城市缩小到 80%
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const flat = (c, e) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, flatShading: true }, e || {}));
    const glowMat = c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4 });

    // 发光贴图（给路灯、广场、楼顶灯用）
    const glowTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 128;
      const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,220,140,1)"); gr.addColorStop(.3, "rgba(255,175,70,.5)"); gr.addColorStop(1, "rgba(255,150,40,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
    })();
    const sprite = (size, op, color) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: color || 0xffffff, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); s.scale.set(size, size, 1); return s; };

    /* --- 小岛、道路、广场 --- */
    const R = 11.5;
    const top = new T.Mesh(new T.CylinderGeometry(R, R + .25, .7, 64), flat(0x2e5244)); top.position.y = -.35; top.receiveShadow = true;
    const cliff = new T.Mesh(new T.CylinderGeometry(R + .25, R * .5, 3.6, 64), flat(0x4a3b33)); cliff.position.y = -2.5;
    const shore = new T.Mesh(new T.TorusGeometry(R + .05, .16, 6, 80), flat(0xd9c49a)); shore.rotation.x = Math.PI / 2; shore.position.y = .02;
    world.add(top, cliff, shore);
    const roadMat = flat(0x3a3d47);
    const ROAD_W = 1.0;
    // 两条十字大道 + 一条环路
    [[R * 2 - 1.2, ROAD_W, 0], [ROAD_W, R * 2 - 1.2, 0]].forEach(([w, d]) => { const r = new T.Mesh(new T.BoxGeometry(w, .04, d), roadMat); r.position.y = .02; r.receiveShadow = true; world.add(r); });
    const ringR = 6.2;
    const ring = new T.Mesh(new T.RingGeometry(ringR - .45, ringR + .45, 72), roadMat); ring.rotation.x = -Math.PI / 2; ring.position.y = .03; world.add(ring);
    // 中心广场：圆形地面、喷泉、暖光
    const plaza = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, .08, 32), flat(0xc9b48a)); plaza.position.y = .04; world.add(plaza);
    const fount = new T.Mesh(new T.CylinderGeometry(.75, .85, .3, 24), flat(0xe8dcc0)); fount.position.y = .2; world.add(fount);
    const water = new T.Mesh(new T.CylinderGeometry(.62, .62, .05, 24), glowMat(0x7cc4f2)); water.position.y = .36; world.add(water);
    const jet = new T.Mesh(new T.CylinderGeometry(.05, .12, .9, 8), new T.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x7cc4f2, emissiveIntensity: 1, transparent: true, opacity: .8 })); jet.position.y = .8; world.add(jet);
    const halo = sprite(22, .8); halo.position.set(0, 1.6, 0); world.add(halo);
    // 路灯：沿大道和环路
    const lampPts = [];
    for (let t = 2.4; t < R - 1; t += 1.6) [[t, .7], [-t, -.7], [.7, -t], [-.7, t]].forEach(p => lampPts.push(p));
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 9) lampPts.push([Math.cos(a) * (ringR + .65), Math.sin(a) * (ringR + .65)]);
    lampPts.forEach(([x, z]) => {
      const pole = new T.Mesh(new T.CylinderGeometry(.025, .03, .55, 5), flat(0x2a2a2e)); pole.position.set(x, .28, z);
      const bulb = new T.Mesh(new T.SphereGeometry(.06, 8, 6), glowMat(0xffd27a)); bulb.position.set(x, .58, z);
      const s = sprite(.9, .55); s.position.set(x, .6, z);
      world.add(pole, bulb, s);
    });
    // 小车：沿大道来回开，车灯发光
    const cars = [];
    for (let i = 0; i < 10; i++) {
      const g = new T.Group();
      const body = new T.Mesh(new T.BoxGeometry(.45, .18, .24), flat(pick([0xff6b4a, 0xffc21a, 0x7cc4f2, 0xfbf4e4, 0x5cc48a])));
      body.position.y = .14; const cab = new T.Mesh(new T.BoxGeometry(.24, .12, .2), flat(0x2a2a30)); cab.position.set(-.03, .28, 0);
      const hl = new T.Mesh(new T.BoxGeometry(.02, .05, .18), glowMat(0xfff1c4)); hl.position.set(.23, .15, 0);
      g.add(body, cab, hl); world.add(g);
      cars.push({ g, axis: i % 2, lane: (i % 4 < 2 ? .25 : -.25), pos: (Math.random() - .5) * 2 * (R - 1.5), dir: i % 4 < 2 ? 1 : -1, sp: 1.2 + Math.random() * 1.4 });
    }

    /* --- 窗户贴图 --- */
    const BASES = ["#3B2F3A", "#2F3A4A", "#4A3A2E", "#2E4038", "#3A3150", "#40353F"];
    function windowTex(cols, rows, lit) {
      const c = document.createElement("canvas"); c.width = 64; c.height = 128;
      const g = c.getContext("2d"); g.fillStyle = pick(BASES); g.fillRect(0, 0, 64, 128);
      const cw = 64 / cols, rh = 128 / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        g.fillStyle = Math.random() < lit ? pick(["#ffd27a", "#ffc21a", "#fff1c4", "#ffe2a0"]) : "rgba(0,0,0,.25)";
        g.fillRect(i * cw + cw * .22, j * rh + rh * .22, cw * .56, rh * .5);
      }
      const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; return t;
    }
    const texPool = []; for (let i = 0; i < 14; i++) texPool.push(windowTex(2 + (i % 3), 5 + (i % 6), .35 + (i % 5) * .12));
    const winMat = () => { const t = pick(texPool); return new T.MeshStandardMaterial({ color: 0xffffff, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0, roughness: .8 }); };
    const roofMat = flat(0x3b3552);
    function block(w, h, d, side) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), [side, side, roofMat, roofMat, side, side]); m.castShadow = true; m.receiveShadow = true; return m; }

    /* --- 建筑种类 --- */
    function tower(h) {                         // 退台式高楼：下大上小，楼顶有水箱或天线
      const g = new T.Group(), side = winMat(), w = .8 + Math.random() * .35;
      const base = block(w, h * .62, w, side); base.position.y = h * .31; g.add(base);
      const upper = block(w * .72, h * .38, w * .72, side); upper.position.y = h * .62 + h * .19; g.add(upper);
      if (Math.random() < .5) { const tank = new T.Mesh(new T.CylinderGeometry(.12, .12, .22, 8), flat(0x8a6a4a)); tank.position.set(w * .15, h + .11, 0); g.add(tank); }
      else { const a = new T.Mesh(new T.CylinderGeometry(.02, .03, .9, 4), flat(0xcccccc)); a.position.y = h + .45; const tip = new T.Mesh(new T.SphereGeometry(.05, 6, 4), glowMat(0xff6b4a)); tip.position.y = h + .92; g.add(a, tip); }
      g.userData.mats = [side]; return g;
    }
    function spire(h) {                         // 圆柱塔，楼顶一圈彩色灯
      const g = new T.Group(), side = winMat();
      const c = new T.Mesh(new T.CylinderGeometry(.42, .5, h, 10), side); c.position.y = h / 2; c.castShadow = true; g.add(c);
      const crown = new T.Mesh(new T.TorusGeometry(.38, .06, 6, 16), glowMat(pick([0xffc21a, 0x7cc4f2, 0x5cc48a]))); crown.rotation.x = Math.PI / 2; crown.position.y = h + .02; g.add(crown);
      const cap = new T.Mesh(new T.ConeGeometry(.42, .5, 10), roofMat); cap.position.y = h + .25; g.add(cap);
      g.userData.mats = [side]; return g;
    }
    function midrise(h) {                       // 普通楼，楼顶有空调箱
      const g = new T.Group(), side = winMat();
      const m = block(.95, h, .8, side); m.position.y = h / 2; g.add(m);
      for (let i = 0; i < 2; i++) { const ac = new T.Mesh(new T.BoxGeometry(.18, .12, .18), flat(0x9a9aa6)); ac.position.set(-.2 + i * .35, h + .06, .1); g.add(ac); }
      g.userData.mats = [side]; return g;
    }
    function house() {                          // 坡屋顶民居，有烟囱和亮灯的窗
      const g = new T.Group();
      const body = new T.Mesh(new T.BoxGeometry(.8, .55, .7), flat(pick([0xf2e3c6, 0xe9c9a7, 0xd9e2cf, 0xf0d2b0]))); body.position.y = .275; body.castShadow = true;
      const roof = new T.Mesh(new T.CylinderGeometry(.01, .52, .8, 3, 1), flat(pick([0xc8553d, 0x3d6f8c, 0x8a5a3b, 0x5b7f3a])));
      roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.scale.set(1, 1, .9); roof.position.y = .74; roof.castShadow = true;
      const ch = new T.Mesh(new T.BoxGeometry(.1, .25, .1), flat(0x8a5a3b)); ch.position.set(.22, .85, .12);
      const wm = new T.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb347, emissiveIntensity: 0 });
      [-.18, .18].forEach(x => { const w = new T.Mesh(new T.PlaneGeometry(.16, .16), wm); w.position.set(x, .3, .351); g.add(w); });
      g.add(body, roof, ch); g.userData.mats = [wm]; return g;
    }
    function shop() {                           // 小店：彩色雨棚 + 发光招牌
      const g = new T.Group();
      const body = new T.Mesh(new T.BoxGeometry(.9, .5, .7), flat(0xf6ead2)); body.position.y = .25; body.castShadow = true;
      const aw = new T.Mesh(new T.BoxGeometry(.94, .06, .3), flat(pick([0xff6b4a, 0xffc21a, 0x3fb86a, 0x7cc4f2]))); aw.position.set(0, .42, .45); aw.rotation.x = .25;
      const sign = new T.Mesh(new T.BoxGeometry(.5, .1, .02), new T.MeshStandardMaterial({ color: 0xfff1c4, emissive: pick([0xff6b4a, 0xffc21a, 0x7cc4f2]), emissiveIntensity: 0 }));
      sign.position.set(0, .56, .36);
      g.add(body, aw, sign); g.userData.mats = [sign.material]; return g;
    }
    function tree() {
      const g = new T.Group();
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const x = (Math.random() - .5) * .5, z = (Math.random() - .5) * .5, s = .7 + Math.random() * .5;
        const tr = new T.Mesh(new T.CylinderGeometry(.04, .06, .3 * s, 5), flat(0x6b4a2b)); tr.position.set(x, .15 * s, z);
        const cn = Math.random() < .5 ? new T.Mesh(new T.ConeGeometry(.28 * s, .8 * s, 6), flat(pick([0x3fb86a, 0x2e8b57, 0x5cc48a])))
                                      : new T.Mesh(new T.IcosahedronGeometry(.3 * s, 0), flat(pick([0x3fb86a, 0x4fa86a, 0x6cc48a])));
        cn.position.set(x, .3 * s + .3 * s, z); cn.castShadow = true; g.add(tr, cn);
      }
      return g;
    }
    function solar() {
      const g = new T.Group();
      for (let i = 0; i < 2; i++) { const p = new T.Mesh(new T.BoxGeometry(.8, .04, .32), new T.MeshStandardMaterial({ color: 0x2f6fb0, metalness: .5, roughness: .25, emissive: 0x1b3d6b, emissiveIntensity: .5 })); p.position.set(0, .25, -.2 + i * .42); p.rotation.x = -.5; g.add(p); }
      return g;
    }
    const turbines = [];
    function turbine() {
      const g = new T.Group();
      const pole = new T.Mesh(new T.CylinderGeometry(.04, .07, 2.4, 6), flat(0xeeeeee)); pole.position.y = 1.2; g.add(pole);
      const rot = new T.Group(); rot.position.set(0, 2.4, .08);
      for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.BoxGeometry(.06, 1, .02), flat(0xffffff)); b.position.y = .5; const h = new T.Group(); h.add(b); h.rotation.z = i * 2.094; rot.add(h); }
      const tip = new T.Mesh(new T.SphereGeometry(.05, 6, 4), glowMat(0xff6b4a)); tip.position.y = 2.5;
      g.add(rot, tip); turbines.push(rot); return g;
    }

    /* --- 地块：避开道路和广场，从中心往外排序 --- */
    const onRoad = (x, z) => Math.abs(x) < ROAD_W * .9 || Math.abs(z) < ROAD_W * .9 || Math.abs(Math.hypot(x, z) - ringR) < .95;
    const plots = [];
    for (let x = -R; x <= R; x += 1.15) for (let z = -R; z <= R; z += 1.15) {
      const d = Math.hypot(x, z); if (d > R - .8 || d < 2.3 || onRoad(x, z)) continue;
      plots.push({ x: x + (Math.random() - .5) * .2, z: z + (Math.random() - .5) * .2, d });
    }
    const order = () => plots.sort((a, b) => a.d - b.d + (Math.random() - .5) * 1.4);
    order();
    function makeFor(p) {
      const k = p.d / R, r = Math.random();
      if (k < .45) return r < .4 ? tower(2.4 + (1 - k) * 3 * Math.random() + .8) : r < .6 ? spire(2.6 + Math.random() * 2.4) : r < .85 ? midrise(1.2 + Math.random()) : shop();
      if (k < .75) return r < .25 ? midrise(.9 + Math.random() * .9) : r < .65 ? house() : r < .8 ? shop() : r < .93 ? tree() : solar();
      return r < .45 ? tree() : r < .65 ? house() : r < .82 ? solar() : turbine();
    }

    const built = [];
    let next = 0, phase = "grow", wait = 0, tGrow = 0;
    function grow(dt) {
      if (phase === "grow") {
        tGrow += dt;
        while (tGrow > .055 && next < plots.length) {
          tGrow -= .055;
          const p = plots[next++], o = makeFor(p);
          o.position.set(p.x, 0, p.z); o.rotation.y = Math.round(Math.random() * 4) * Math.PI / 2 + (Math.random() - .5) * .2; o.scale.set(1, .01, 1);
          o.userData.t = 0; world.add(o); built.push(o);
        }
        if (next >= plots.length) { phase = "hold"; wait = 10; }
      } else if (phase === "hold") {
        wait -= dt; if (wait <= 0) phase = "sink";
      } else if (phase === "sink") {
        built.forEach(o => { o.scale.y = Math.max(.01, o.scale.y - dt * 2.5); });
        if (built.every(o => o.scale.y <= .02)) { built.forEach(o => world.remove(o)); built.length = 0; turbines.length = 0; next = 0; phase = "grow"; order(); }
      }
      built.forEach(o => {
        if (o.userData.t < 1 && phase !== "sink") {
          o.userData.t = Math.min(1, o.userData.t + dt * 2.2);
          const k = o.userData.t, c = 1.8, e = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
          o.scale.y = Math.max(.01, e);
        }
        if (o.userData.mats && o.userData.t >= 1) o.userData.mats.forEach(m => { if (m.emissiveIntensity < 1) m.emissiveIntensity = Math.min(1, m.emissiveIntensity + dt * .9); });
      });
    }
    if (reduce) { plots.forEach(p => { const o = makeFor(p); o.position.set(p.x, 0, p.z); world.add(o); (o.userData.mats || []).forEach(m => m.emissiveIntensity = 1); }); phase = "static"; }

    let mx = 0, my = 0, ang = .5, last = performance.now(), visible = true;
    addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    new IntersectionObserver(es => visible = es[0].isIntersecting).observe(canvas);
    const v = new T.Vector3();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!visible) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.floor(w * renderer.getPixelRatio())) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
      if (phase !== "static") grow(dt);
      ang += dt * (reduce ? 0 : .04);
      const a = ang + mx * .25;
      cam.position.set(Math.sin(a) * 39, 13.5 - my * 1.5, Math.cos(a) * 39);
      cam.lookAt(0, 3.2, 0);
      turbines.forEach(t => t.rotation.z += dt * 2.4);
      cars.forEach(c => {
        if (!reduce) c.pos += c.dir * c.sp * dt;
        const lim = R - 1.4; if (c.pos > lim) c.pos = -lim; if (c.pos < -lim) c.pos = lim;
        if (c.axis) { c.g.position.set(c.lane, 0, c.pos); c.g.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
        else { c.g.position.set(c.pos, 0, c.lane); c.g.rotation.y = c.dir > 0 ? 0 : Math.PI; }
      });
      jet.scale.y = 1 + Math.sin(now / 300) * .15;
      warm.intensity = 2.2 + Math.sin(now / 900) * .25;
      renderer.render(scene, cam);
      v.set(0, 1.8 * .8, 0).project(cam);
      const r = canvas.getBoundingClientRect();
      origin.x = r.left + (v.x + 1) / 2 * r.width; origin.y = r.top + (1 - v.y) / 2 * r.height;
      hero.style.setProperty("--ox", origin.x + "px"); hero.style.setProperty("--oy", (origin.y - r.top) + "px");
      if (!origin.ready) { origin.ready = true; window.dispatchEvent(new Event("cityready")); }
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- 2. 打开网页时喷出一次的装饰：带拖尾，然后定格成背景 ---------------- */
  (function burst() {
    const cv = document.getElementById("heroBurst"), g = cv.getContext("2d");
    const dpr = Math.min(devicePixelRatio, 2);
    const COLORS = { coin: "#FFC21A", token: "#9aa3b5", card: null, leaf: "#5CC48A", spark: "#FFE7A3" };
    const bands = ["#FFC21A", "#5CC48A", "#7CC4F2", "#FF6B4A"];
    const kinds = ["coin", "coin", "coin", "token", "token", "card", "card", "card", "leaf", "leaf", "spark", "spark", "spark"];
    const N = 46, DUR = 1.8;
    // 每个装饰的终点用「相对屏幕的比例」记下来，窗口大小变了也能重画
    const parts = [];
    for (let i = 0; i < N; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.9;
      const dist = .16 + Math.pow(Math.random(), .7) * .4;               // 终点离中心的距离（占屏幕宽度的比例）
      parts.push({ k: kinds[i % kinds.length], dx: Math.cos(a) * dist, dy: Math.sin(a) * dist * .62,
        delay: Math.random() * .5, rot: Math.random() * 6, spin: (Math.random() - .5) * 3, band: bands[i % 4], s: .7 + Math.random() * .6 });
    }
    let o0 = null, t0 = 0, done = false;
    function size() { const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); return [w, h]; }
    function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function shape(p) {
      if (p.k === "coin") { g.shadowColor = "#FFC21A"; g.shadowBlur = 16; g.fillStyle = "#FFC21A"; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = "#B8860B"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 5.5, 0, 7); g.stroke(); }
      else if (p.k === "token") { g.shadowColor = "#9aa3b5"; g.shadowBlur = 10; g.fillStyle = "#2a2a30"; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; g.stroke(); }
      else if (p.k === "card") { g.shadowColor = p.band; g.shadowBlur = 18; g.fillStyle = "#FBF4E4"; rr(-9, -13, 18, 26, 3); g.fill(); g.shadowBlur = 0; g.fillStyle = p.band; rr(-9, -13, 18, 7, 3); g.fill(); }
      else if (p.k === "leaf") { g.shadowColor = "#5CC48A"; g.shadowBlur = 12; g.fillStyle = "#5CC48A"; g.beginPath(); g.ellipse(0, 0, 9, 4.5, 0, 0, 7); g.fill(); }
      else { g.shadowColor = "#FFE7A3"; g.shadowBlur = 14; g.fillStyle = "#FFF6D8"; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 1.6 : 6; g.lineTo(Math.cos(i * .785) * r, Math.sin(i * .785) * r); } g.fill(); }
    }
    function render(t) {               // t：动画进行了多少秒；定格时传一个很大的数
      const [W, H] = [cv.clientWidth, cv.clientHeight];
      g.clearRect(0, 0, W, H);
      const ox = o0.x / innerWidth * W, oy = o0.y;
      parts.forEach(p => {
        const k = Math.max(0, Math.min(1, (t - p.delay) / DUR));
        if (k <= 0) return;
        const e = 1 - Math.pow(1 - k, 3);                                   // 先快后慢，停下来
        const x = ox + p.dx * W * e, y = oy + p.dy * W * e;
        const tail = Math.max(0, e - .28), tx = ox + p.dx * W * tail, ty = oy + p.dy * W * tail;
        const col = COLORS[p.k] || p.band;
        // 拖尾：从尾部透明到头部半透明的一条线
        const gr = g.createLinearGradient(tx, ty, x, y); gr.addColorStop(0, col + "00"); gr.addColorStop(1, col + (k < 1 ? "AA" : "55"));
        g.strokeStyle = gr; g.lineWidth = 2.2 * p.s; g.lineCap = "round"; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke();
        const s = p.s * (.6 + e * .7), alpha = k < 1 ? Math.min(1, k * 4) : .82;
        g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(p.rot + p.spin * e); g.scale(s, s); shape(p); g.restore();
      });
    }
    function frame(now) {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      render(t);
      if (t < DUR + .6) requestAnimationFrame(frame); else done = true;   // 动画结束后不再刷新，画面定格
    }
    addEventListener("cityready", () => {
      o0 = { x: origin.x, y: origin.y - cv.getBoundingClientRect().top };
      size();
      // 定格后的装饰不要压在 logo 和标语上：终点落在这块区域里的，重新换一个方向
      const W = cv.clientWidth, cr = cv.getBoundingClientRect(), hr = document.querySelector(".hero-head").getBoundingClientRect();
      const box = { l: hr.left - cr.left - 30, r: hr.right - cr.left + 30, t: hr.top - cr.top - 30, b: hr.bottom - cr.top + 24 };
      const inBox = p => { const x = o0.x + p.dx * W, y = o0.y + p.dy * W; return x > box.l && x < box.r && y > box.t && y < box.b; };
      for (let i = parts.length - 1; i >= 0; i--) {
        let n = 0;
        while (inBox(parts[i]) && n++ < 30) { const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.9, d = .16 + Math.pow(Math.random(), .7) * .4; parts[i].dx = Math.cos(a) * d; parts[i].dy = Math.sin(a) * d * .62; }
        if (inBox(parts[i])) parts.splice(i, 1);
      }
      if (reduce) { done = true; render(99); } else requestAnimationFrame(frame);
    }, { once: true });
    addEventListener("resize", () => { if (!o0) return; size(); if (done) render(99); });
  })();

  /* ---------------- 3. 前景的入口牌：游戏介绍、规则、试玩三张 ---------------- */
  (function hand() {
    const cards = [
      { href: "#intro", kicker: "Meet", title: "The game", note: "What it is and who it is for", color: "#FFC21A", art: "box", i: -1 },
      { href: "#rules", kicker: "Read", title: "The rules", note: "Five minutes to learn", color: "#FF6B4A", art: "match", i: 0 },
      { href: "#lab", kicker: "Try", title: "Play it", note: "Against the computer", color: "#3FB86A", art: "play", i: 1 }
    ];
    const ART = {
      box: '<rect x="18" y="30" width="64" height="46" rx="5" fill="#FFC21A"/><rect x="18" y="30" width="64" height="12" rx="4" fill="#E5A800"/><circle cx="38" cy="58" r="9" fill="#4A86C5"/><circle cx="35" cy="55" r="3" fill="#5CC48A"/><rect x="54" y="50" width="16" height="20" rx="2" fill="#FBF4E4"/>',
      match: '<g transform="rotate(-12 38 52)"><rect x="22" y="26" width="32" height="46" rx="4" fill="#FBF4E4" stroke="#FF6B4A" stroke-width="4"/><circle cx="38" cy="46" r="7" fill="#FF6B4A"/></g><g transform="rotate(10 62 52)"><rect x="46" y="26" width="32" height="46" rx="4" fill="#FBF4E4" stroke="#3FB86A" stroke-width="4"/><path d="M62 38 l7 12 h-14 z" fill="#3FB86A"/></g>',
      play: '<circle cx="50" cy="52" r="26" fill="#FBF4E4"/><path d="M44 40 L62 52 L44 64 Z" fill="#2E8B57"/>'
    };
    const nav = document.getElementById("handNav");
    cards.forEach(c => {
      const a = document.createElement("a");
      a.className = "hcard"; a.href = c.href; a.style.setProperty("--c", c.color); a.style.setProperty("--i", c.i);
      a.innerHTML = '<span class="hc-lift"><span class="hc-beam" aria-hidden="true"></span><span class="hc-face"><span class="hc-kicker">' + c.kicker + '</span>' +
        '<span class="hc-title">' + c.title + '</span><span class="hc-note">' + c.note + '</span>' +
        '<svg class="hc-art" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="52" r="44" fill="#FBF4E4" opacity=".55"/>' + ART[c.art] + '</svg></span></span>';
      nav.appendChild(a);
    });
    // 提示光：轮流在一张牌的边上转一圈，告诉访客「牌可以点」
    let hint = 0; const all = [...nav.children];
    if (!reduce) setInterval(() => { all.forEach(c => c.classList.remove("is-hint")); all[hint++ % all.length].classList.add("is-hint"); }, 2600);
    all.forEach(c => {
      c.addEventListener("pointermove", e => {
        const r = c.getBoundingClientRect();
        c.style.setProperty("--rx", ((e.clientY - r.top) / r.height - .5) * -12 + "deg");
        c.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 14 + "deg");
      });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
      // 点击：牌先飞到画面中央放大，然后整屏被金光吞没，在目标页上散开（和往下滚时是同一种转场）
      c.addEventListener("click", e => {
        e.preventDefault();
        const target = c.getAttribute("href");
        if (reduce) return warpTo(target);
        const r = c.getBoundingClientRect();
        c.style.setProperty("--fx", innerWidth / 2 - (r.left + r.width / 2) + "px");
        c.style.setProperty("--fy", innerHeight / 2 - (r.top + r.height / 2) + "px");
        c.classList.add("is-chosen"); nav.classList.add("has-chosen");
        setTimeout(() => warpTo(target), 380);
        setTimeout(() => { c.classList.remove("is-chosen"); nav.classList.remove("has-chosen"); }, 1600);
      });
    });
  })();

  /* ---------------- 4. 转场：金光铺满 → 瞬间换到目标位置 → 金光散开，目标页从光里浮现 ----------------
     原理：真正的「跳转」是瞬间完成的（scrollTo 不带动画），但它发生在一层不透明的金光后面，
     所以眼睛看到的是「光吞没旧画面，再吐出新画面」。 */
  const warp = document.getElementById("warp");
  window.warpTo = function (hash) {
    const el = document.querySelector(hash); if (!el) return;
    if (reduce) { el.scrollIntoView(); return; }
    warp.classList.remove("out"); warp.classList.add("in");
    setTimeout(() => {
      const html = document.documentElement, prev = html.style.scrollBehavior;
      html.style.scrollBehavior = "auto";
      el.scrollIntoView({ block: "start" });
      html.style.scrollBehavior = prev;
      el.classList.remove("arrive"); void el.offsetWidth; el.classList.add("arrive");
      warp.classList.remove("in"); warp.classList.add("out");
    }, 520);
  };
  document.querySelectorAll("[data-warp]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); warpTo(a.getAttribute("href")); }));

  /* ---------------- 5. 视差 + 滚动转场 ----------------
     p = 首屏已经滚过的比例（0 到 1）。.hero 有 2 屏多高，.hero-stage 用 position: sticky 粘住，
     所以滚动时舞台不动，只是 p 在变；三层按不同速度移动，看起来就有远近（视差）。
     p 到 0.55 以后三层淡出；p 到 0.72 以后第 2 页的开场句从光里浮现。 */
  const stage = hero.querySelector(".hero-stage");
  const back = hero.querySelector(".hl-back"), mid = hero.querySelector(".hl-mid"), front = hero.querySelector(".hl-front");
  const hint = hero.querySelector(".hero-hint"), head = hero.querySelector(".hero-head"), handNav = document.getElementById("handNav"), emerge = hero.querySelector(".hero-emerge");
  const small = matchMedia("(max-width: 860px)").matches;
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };   // smoothstep：两头慢、中间快的 0→1
  window.heroState = { p: 0, origin };
  function scrollFX() {
    const r = hero.getBoundingClientRect(), span = hero.offsetHeight - innerHeight;
    const p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
    window.heroState.p = p;
    if (reduce) return;
    const fade = 1 - ss(.55, .8, p), vh = innerHeight / 100;
    back.style.transform = "translateY(" + (-p * 6 * vh) + "px) scale(" + (1 + p * .12) + ")";
    back.style.opacity = .25 + .75 * fade;
    if (!small) { mid.style.transform = "translateY(" + (-p * 18 * vh) + "px) scale(" + (1 + p * .22) + ")"; mid.style.opacity = fade; }
    head.style.transform = "translate(-50%," + (-p * 34 * vh) + "px)"; head.style.opacity = 1 - ss(.12, .4, p);
    hint.style.opacity = 1 - ss(.05, .2, p);
    handNav.style.transform = "translate(-50%," + (p * 48 * vh) + "px)"; handNav.style.opacity = 1 - ss(.25, .55, p);
    const e = ss(.72, .96, p);
    emerge.style.opacity = e; emerge.style.transform = "translate(-50%," + ((1 - e) * 40) + "px) scale(" + (.94 + .06 * e) + ")";
    emerge.style.visibility = e > 0 ? "visible" : "hidden";
    stage.style.setProperty("--flash", ss(.5, .78, p) * (1 - ss(.9, 1, p) * .6));
  }
  addEventListener("scroll", scrollFX, { passive: true });
  addEventListener("resize", scrollFX);
  scrollFX();

  /* 导航条：离开首屏后出现底色 */
  const navBar = document.getElementById("nav");
  const navFX = () => navBar.classList.toggle("solid", scrollY > hero.offsetHeight - innerHeight * .4);
  addEventListener("scroll", navFX, { passive: true }); navFX();
})();
