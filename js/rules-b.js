/* =====================================================================
   规则数据 · Version B（规则 2：Climate Civilization 入门盒「第一个十年」v0.1）
   ---------------------------------------------------------------------
   这里只放「数据」，不放画面代码。改规则 = 改这个文件。
   来源：桌游规则实验室 mvp/Climate-Civilization-入门盒-v0.1.pdf（数值取自规则版本 v0005）
   已知问题：只建煤电厂的打法胜率过高（mvp/sim_check.py，2 万局脚本对手模拟）。
   ===================================================================== */
window.RULES_B = {
  id: "B",
  version: "rule2-starter-v0.1",
  name: "City Builders",
  players: "3–4",
  time: "≈45 min",
  rounds: 8,
  start: { prosperity: 2, gold: 6, tokens: 0 },
  tax: 2,                         // 每回合基础税（红区没有）
  saveGold: 1,                    // 「储蓄」行动拿 1 金
  slots: [{ upTo: 15, max: 3 }, { upTo: Infinity, max: 5 }], // 繁荣 ≤15 时 3 座，≥16 时 5 座
  zones: [                        // 按自己的黑筹码分区
    { name: "green",  min: 0,  extraLoss: 0, endPenalty: 0, tax: true },
    { name: "yellow", min: 6,  extraLoss: 1, endPenalty: 3, tax: true },
    { name: "red",    min: 12, extraLoss: 1, endPenalty: 6, tax: false }
  ],
  stage2At: 24,                   // 气候轨到 24：洗入第 2 级灾害
  stage3At: 42,                   // 到 42：洗入第 3 级灾害
  endProsperity: 30,              // 一半城市繁荣 ≥30 时提前结束
  facilities: [
    { id: "coal",    name: "Coal Plant",       cls: "High emission", cost: 3, pro: 3, gold: 1, emit: 2, icon: "🏭", color: "#5b5f66",
      fact: "Coal power emits roughly twice the CO₂ per unit of electricity as gas." },
    { id: "factory", name: "Factory",          cls: "Economy",       cost: 3, pro: 2, gold: 1, emit: 1, icon: "⚙️", color: "#b07d4f",
      fact: "Industry creates jobs and output, but uses a lot of energy." },
    { id: "market",  name: "Market Street",    cls: "Economy",       cost: 2, pro: 1, gold: 2, emit: 1, icon: "🏪", color: "#e8a33d",
      fact: "Shops and services use less energy than heavy industry." },
    { id: "solar",   name: "Solar Park",       cls: "Clean",         cost: 6, pro: 2, gold: 1, emit: 0, icon: "☀️", color: "#3f8fd2", clean: true,
      fact: "Solar panels emit almost nothing while running." },
    { id: "recycle", name: "Recycling Center", cls: "Governance",    cost: 3, pro: 1, gold: 0, emit: 0, icon: "♻️", color: "#3fb86a", recycle: 1,
      fact: "Recycling cuts emissions from making new materials." },
    { id: "forest",  name: "Forest Park",      cls: "Adaptation",    cost: 2, pro: 0, gold: 0, emit: 0, icon: "🌳", color: "#2e8b57", shields: { heat: 1 },
      fact: "Trees shade streets and cool the city in heatwaves." },
    { id: "seawall", name: "Seawall",          cls: "Adaptation",    cost: 4, pro: 0, gold: 0, emit: 0, icon: "🧱", color: "#7a8c99", shields: { flood: 1, storm: 1 },
      fact: "Seawalls reduce flood damage but do not cut emissions." }
  ],
  // 事件牌。kind: disaster（灾害）/ calm / summit / tech / aid / protest
  events: {
    stage1: [
      { kind: "disaster", hazard: "flood", level: 1, loss: 2, name: "Flood" },
      { kind: "disaster", hazard: "heat",  level: 1, loss: 2, name: "Heatwave" },
      { kind: "calm", name: "Calm Year" }, { kind: "calm", name: "Calm Year" },
      { kind: "summit", name: "Climate Summit" }, { kind: "summit", name: "Climate Summit" },
      { kind: "tech", name: "Tech Breakthrough" },
      { kind: "aid", name: "International Aid" },
      { kind: "protest", name: "Public Protest" }
    ],
    stage2: [
      { kind: "disaster", hazard: "flood",   level: 2, loss: 3, name: "Great Flood" },
      { kind: "disaster", hazard: "heat",    level: 2, loss: 3, name: "Severe Heatwave" },
      { kind: "disaster", hazard: "drought", level: 2, loss: 3, name: "Drought" },
      { kind: "disaster", hazard: "storm",   level: 2, loss: 3, name: "Storm" }
    ],
    stage3: [
      { kind: "disaster", hazard: "storm",   level: 3, loss: 4, name: "Super Typhoon" },
      { kind: "disaster", hazard: "storm",   level: 3, loss: 4, name: "Super Typhoon" },
      { kind: "disaster", hazard: "heat",    level: 3, loss: 4, name: "Extreme Heatwave" },
      { kind: "disaster", hazard: "heat",    level: 3, loss: 4, name: "Extreme Heatwave" },
      { kind: "disaster", hazard: "drought", level: 3, loss: 4, name: "Mega Drought" },
      { kind: "disaster", hazard: "flood",   level: 3, loss: 4, name: "Mega Flood" }
    ]
  },
  eventText: {
    calm: "Nothing happens this year.",
    summit: "Each city may pay 0–3 gold. If the total reaches 8, every city removes 2 black tokens. If not, flip another event.",
    tech: "Clean facilities cost 2 less this round.",
    aid: "The city with the lowest prosperity gets +3 gold.",
    protest: "Cities in the yellow or red zone pay 2 gold (or lose 2 prosperity)."
  },
  summitTarget: 8,
  // 四座城市与开局指南（前 3 回合照做）
  cities: [
    { name: "Harbor City",   style: "Industry first", guide: ["coal", "factory", "seawall"] },
    { name: "Sun City",      style: "Green path",     guide: ["market", "recycle", "solar"] },
    { name: "Forest Town",   style: "Balanced",       guide: ["factory", "forest", "market"] },
    { name: "Market Town",   style: "Trade first",    guide: ["market", "market", "save"] }
  ],
  hazardIcon: { flood: "🌊", heat: "🔥", drought: "🏜️", storm: "🌪️" }
};
