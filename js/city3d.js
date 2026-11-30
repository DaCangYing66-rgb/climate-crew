/* =====================================================================
   风格化 3D 城市（用 Three.js）
   - 城市只是视觉展示，不能点击建筑（需求文档 4）
   - 建筑数量随繁荣度增加；排放越多，天空越灰
   - 灾害：洪水（水面上涨）、热浪（橙色光）、干旱（地面变黄）、风暴（下雨 + 镜头晃动）
   ===================================================================== */
window.City3D = function (canvas, opts) {
  opts = opts || {};
  const T = THREE;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 200);
  const camBase = opts.camera || { r: 22, h: 14 };
  scene.fog = new T.Fog(0x000000, 30, 90);

  // 灯光
  const hemi = new T.HemisphereLight(0xffffff, 0x445544, 0.7);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, 0.9);
  sun.position.set(10, 18, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
  scene.add(sun);

  const world = new T.Group();
  scene.add(world);

  // 材质小工具：带一点平面着色，看起来像手工模型
  const mat = (c, extra) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, flatShading: true }, extra || {}));
  const groundMat = mat(0x8fcf7a);
  const baseColor = new T.Color(0x8fcf7a), dryColor = new T.Color(0xd9b56b);

  /* ---------- 一座城市 = 一个圆形小岛 ---------- */
  function makeIsland(radius, x, z) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    const top = new T.Mesh(new T.CylinderGeometry(radius, radius * 1.02, .6, 40), groundMat);
    top.position.y = -.3; top.receiveShadow = true;
    const rock = new T.Mesh(new T.CylinderGeometry(radius * 1.02, radius * .7, 2.2, 40), mat(0x7b6a55));
    rock.position.y = -1.7;
    g.add(top, rock);
    world.add(g);
    return { group: g, radius, buildings: {}, houses: [] };
  }

  const main = makeIsland(opts.mainRadius || 7, 0, 0);
  const others = [];
  (opts.others || []).forEach((o, i) => {
    const a = (i / (opts.others.length)) * Math.PI * 2 + Math.PI * .25;
    others.push(makeIsland(3.6, Math.cos(a) * 15, Math.sin(a) * 15 - 2));
  });

  // 设施位置（5 个槽位）与民居位置
  const facSpots = [[-3.2, -1.6], [3.0, -2.2], [-1.0, 3.4], [3.4, 2.4], [-4.2, 2.2]];
  const houseSpots = [];
  for (let r = 1.2; r < 6.3; r += 1.25)
    for (let a = 0; a < Math.PI * 2; a += 1.05 / r * 1.5)
      houseSpots.push([Math.cos(a + r) * r, Math.sin(a + r) * r]);
  // 民居避开设施位置
  for (let i = houseSpots.length - 1; i >= 0; i--)
    if (facSpots.some(f => Math.hypot(f[0] - houseSpots[i][0], f[1] - houseSpots[i][1]) < 1.5)) houseSpots.splice(i, 1);

  /* ---------- 建筑模型 ---------- */
  function box(w, h, d, c, extra) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c, extra));
    m.position.y = h / 2; m.castShadow = true; m.receiveShadow = true; return m;
  }
  const windowMat = new T.MeshStandardMaterial({ color: 0xfff1b8, emissive: 0xffc860, emissiveIntensity: 0 });
  const allWindows = [];
  function house() {
    const g = new T.Group();
    const colors = [0xf4e3c3, 0xf7c6a3, 0xe7efe0, 0xcfe3ef, 0xf2d58a];
    const h = .5 + Math.random() * .5;
    g.add(box(.7, h, .7, colors[Math.floor(Math.random() * colors.length)]));
    const roof = new T.Mesh(new T.ConeGeometry(.6, .45, 4), mat([0xc8553d, 0x3d6f8c, 0x6b8f3d][Math.floor(Math.random() * 3)]));
    roof.position.y = h + .22; roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    const win = new T.Mesh(new T.PlaneGeometry(.18, .18), windowMat);
    win.position.set(0, h * .55, .351);
    g.add(roof, win);
    allWindows.push(win);
    return g;
  }
  const smokes = [];
  const BUILD = {
    coal() {
      const g = new T.Group();
      g.add(box(1.6, 1, 1.2, 0x5b5f66));
      const ch = new T.Mesh(new T.CylinderGeometry(.18, .25, 2.2, 10), mat(0x8a8f99));
      ch.position.set(.5, 1.1, 0); ch.castShadow = true; g.add(ch);
      const s = { group: g, puffs: [] };
      for (let i = 0; i < 5; i++) {
        const p = new T.Mesh(new T.SphereGeometry(.28, 8, 6), new T.MeshStandardMaterial({ color: 0x777777, transparent: true, opacity: .5 }));
        p.position.set(.5, 2.3 + i * .5, 0); p.userData.t = i / 5; g.add(p); s.puffs.push(p);
      }
      smokes.push(s); return g;
    },
    factory() {
      const g = new T.Group();
      g.add(box(1.8, .8, 1.2, 0xb07d4f));
      for (let i = 0; i < 3; i++) {
        const t = new T.Mesh(new T.CylinderGeometry(.01, .32, .5, 3), mat(0x8c5a33));
        t.rotation.z = Math.PI / 2; t.rotation.y = Math.PI / 2;
        t.position.set(-.6 + i * .6, 1.0, 0); g.add(t);
      }
      return g;
    },
    market() {
      const g = new T.Group();
      [[-.45, 0xe8a33d], [.45, 0xff6b4a]].forEach(([x, c]) => {
        const b = box(.8, .7, .8, 0xf6ead2); b.position.x = x; g.add(b);
        const aw = box(.86, .08, .4, c); aw.position.set(x, .62, .45); g.add(aw);
      });
      return g;
    },
    solar() {
      const g = new T.Group();
      for (let i = 0; i < 3; i++) {
        const p = box(1.5, .06, .55, 0x2f6fb0, { metalness: .4, roughness: .3 });
        p.position.set(0, .35, -.7 + i * .7); p.rotation.x = -.5; g.add(p);
      }
      return g;
    },
    recycle() {
      const g = new T.Group();
      const c = new T.Mesh(new T.CylinderGeometry(.55, .55, 1.1, 14), mat(0x3fb86a));
      c.position.y = .55; c.castShadow = true; g.add(c);
      const b = box(.7, .5, .7, 0x2a8a50); b.position.x = .8; g.add(b);
      return g;
    },
    forest() {
      const g = new T.Group();
      [[-.5, -.3], [.4, -.4], [0, .4], [.6, .5], [-.6, .5]].forEach(([x, z]) => {
        const tr = new T.Mesh(new T.CylinderGeometry(.06, .08, .35, 6), mat(0x6b4a2b)); tr.position.set(x, .17, z);
        const cn = new T.Mesh(new T.ConeGeometry(.35, .95, 7), mat(0x2e8b57)); cn.position.set(x, .8, z); cn.castShadow = true;
        g.add(tr, cn);
      });
      return g;
    },
    seawall() {
      const g = new T.Group();
      const w = box(3.2, .55, .35, 0x7a8c99); g.add(w);
      return g;
    }
  };

  /* ---------- 生长动画 ---------- */
  const growing = [];
  function grow(obj) { const k = obj.userData.s || 1; obj.scale.set(k, .01, k); growing.push({ obj, t: 0 }); }

  function place(isl, spot, obj, scale) {
    obj.position.set(spot[0] * (isl.radius / 7), 0, spot[1] * (isl.radius / 7));
    obj.rotation.y = Math.random() * .6 - .3;
    obj.userData.s = scale || 1;
    isl.group.add(obj); grow(obj);
  }

  /* 公开方法：设置某座城市的设施清单（数组，例如 ["coal","market"]） */
  function setFacilities(list, which) {
    const isl = which == null ? main : others[which];
    if (!isl) return;
    const key = list.join(",");
    if (isl._key === key) return;
    isl._key = key;
    // 简单做法：对比新旧，旧的移除，新的添加
    const old = isl.facObjs || [];
    old.forEach((o, i) => { if (list[i] !== o.type) { isl.group.remove(o.obj); old[i] = null; } });
    isl.facObjs = list.map((type, i) => {
      if (old[i] && old[i].type === type) return old[i];
      const obj = BUILD[type] ? BUILD[type]() : box(1, 1, 1, 0xffffff);
      const s = facSpots[i % facSpots.length];
      place(isl, s, obj, isl === main ? 1 : .55);
      return { type, obj };
    });
  }
  /* 公开方法：繁荣度 → 民居数量 */
  function setProsperity(p, which) {
    const isl = which == null ? main : others[which];
    if (!isl) return;
    const want = Math.max(1, Math.min(houseSpots.length, Math.round(p / (isl === main ? 1.2 : 2))));
    while (isl.houses.length < want) {
      const spot = houseSpots[isl.houses.length];
      // 避开设施位置
      const h = house();
      place(isl, spot, h, isl === main ? .85 : .5);
      isl.houses.push(h);
    }
    while (isl.houses.length > want) { const h = isl.houses.pop(); isl.group.remove(h); }
  }

  /* ---------- 天气与灾害 ---------- */
  let haze = 0;          // 0~1，排放造成的灰霾
  function setHaze(x) { haze = Math.max(0, Math.min(1, x)); }

  const water = new T.Mesh(new T.CylinderGeometry(30, 30, .2, 48), new T.MeshStandardMaterial({ color: 0x3d8fd1, transparent: true, opacity: .55 }));
  water.position.y = -2.5; scene.add(water);
  const rainGeo = new T.BufferGeometry();
  const rainPts = new Float32Array(600 * 3);
  for (let i = 0; i < 600; i++) { rainPts[i * 3] = Math.random() * 30 - 15; rainPts[i * 3 + 1] = Math.random() * 20; rainPts[i * 3 + 2] = Math.random() * 30 - 15; }
  rainGeo.setAttribute("position", new T.BufferAttribute(rainPts, 3));
  const rain = new T.Points(rainGeo, new T.PointsMaterial({ color: 0xaad4ff, size: .12, transparent: true, opacity: 0 }));
  scene.add(rain);

  let fx = null;
  function disaster(hazard) { fx = { hazard, t: 0 }; }

  /* ---------- 主题：白天 / 夜晚 ---------- */
  let night = false;
  function setTheme(isNight) {
    night = isNight;
    hemi.intensity = night ? .35 : .75;
    sun.intensity = night ? .35 : .95;
    sun.color.set(night ? 0x9fb4ff : 0xfff3dc);
    windowMat.emissiveIntensity = night ? 1.3 : 0;
  }
  setTheme(!!opts.night);

  /* ---------- 渲染循环（看不见时暂停，省电） ---------- */
  let visible = true, t0 = performance.now(), mouseX = 0, angle = opts.startAngle || .6;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);
  canvas.addEventListener("mousemove", e => { const r = canvas.getBoundingClientRect(); mouseX = (e.clientX - r.left) / r.width - .5; });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);

  const skyDay = new T.Color(opts.sky || 0xeaf6fb), skyGrey = new T.Color(0x9a9a92);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) { t0 = now; return; }
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    resize();
    angle += dt * (opts.spin == null ? .08 : opts.spin);
    const a = angle + mouseX * .4;
    let shake = 0;

    growing.forEach(g => {            // 建筑从地面"长"出来，略微回弹
      g.t += dt * 1.8; const k = Math.min(1, g.t), c = 1.7;
      const e = 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
      g.obj.scale.y = g.obj.userData.s * Math.max(.01, e);
    });
    for (let i = growing.length - 1; i >= 0; i--) if (growing[i].t >= 1) { growing[i].obj.scale.y = growing[i].obj.userData.s; growing.splice(i, 1); }

    smokes.forEach(s => s.puffs.forEach(p => {
      p.userData.t = (p.userData.t + dt * .25) % 1;
      const k = p.userData.t; p.position.y = 2.2 + k * 3; p.position.x = .5 + k * .8;
      p.scale.setScalar(.6 + k * 1.4); p.material.opacity = .55 * (1 - k);
    }));

    // 灰霾：雾更浓、天更灰
    const hz = haze;
    scene.fog.color.copy(skyDay).lerp(skyGrey, hz * .8);
    if (night) scene.fog.color.set(0x0d1216).lerp(new T.Color(0x3a3a34), hz * .6);
    scene.fog.near = 30 - hz * 18; scene.fog.far = 90 - hz * 45;

    // 灾害特效
    water.position.y = -2.5; rain.material.opacity = 0;
    groundMat.color.copy(baseColor);
    sun.color.set(night ? 0x9fb4ff : 0xfff3dc);
    if (fx) {
      fx.t += dt; const k = fx.t / 3.2; const bump = Math.sin(Math.min(1, k) * Math.PI);
      if (fx.hazard === "flood") water.position.y = -2.5 + bump * 2.75;
      if (fx.hazard === "heat") { sun.color.set(0xff8a3d); sun.intensity = (night ? .35 : .95) + bump * 1.2; }
      if (fx.hazard === "drought") groundMat.color.copy(baseColor).lerp(dryColor, bump);
      if (fx.hazard === "storm") { rain.material.opacity = .8 * bump; shake = bump * .25; }
      if (k >= 1) { fx = null; sun.intensity = night ? .35 : .95; }
    }
    const pos = rain.geometry.attributes.position;
    if (rain.material.opacity > 0) { for (let i = 0; i < 600; i++) { let y = pos.getY(i) - dt * 22; if (y < 0) y = 20; pos.setY(i, y); } pos.needsUpdate = true; }

    camera.position.set(Math.cos(a) * camBase.r + (Math.random() - .5) * shake, camBase.h + (Math.random() - .5) * shake, Math.sin(a) * camBase.r);
    camera.lookAt(0, opts.lookY || 0, 0);
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  return { setFacilities, setProsperity, setHaze, disaster, setTheme, resize };
};
