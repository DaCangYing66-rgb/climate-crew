/* =====================================================================
   规则数据 · Version C（Climate Crew 合作版草案）
   ---------------------------------------------------------------------
   这里只放「数据」，不放画面代码。改规则 = 改这个文件，不用碰其他文件。
   来源：组内文档 Climate_Crew_Game_Rules.pdf（2026-11-20 由 Richard 提供）
   PDF 没写清楚的地方，已经按模拟结果补全（见 docs/学习文档 与 sim/sim_c.py）：
     · 打错后「左边的队友」再试一次（原文是同一人再试，模拟胜率只有约 27%）
     · 每处理 3 个问题翻一张事件（不按「轮」算，否则人数越少事件越多）
     · 36 张行动牌 = 12 种 × 3 张；行动牌堆抽完就把弃牌洗回去
   ===================================================================== */
window.RULES_C = {
  id: "C",
  version: "C-draft-1.1",
  name: "Climate Crew",
  players: "2–6",
  age: "6–12",
  time: "≈20 min",
  // ---- 可以在实验室里调的数字 ----
  handSize: 4,          // 手牌上限：每次都补到这么多
  winAt: 8,             // 解决这么多个问题就赢
  loseAt: 5,            // 放弃这么多个问题就输
  retry: "left",        // 打错后谁再试："self" 同一人 / "left" 左边队友 / "any" 任何有对牌的队友
  eventEvery: 3,        // 每处理几个问题翻一张事件
  copies: 3,            // 每种行动牌几张
  botMistake: 0.20,     // 电脑队友「手里有对的牌却认错」的概率（模拟孩子：五次认错一次，和模拟的假设一致）

  // 12 种行动牌（绿色）。does = 这个习惯做了什么，打错时用它解释「为什么不对」
  actions: [
    { id: "tree",   name: "Plant a tree",      icon: "🌳", does: "Trees clean the air, cool the planet and give animals a home" },
    { id: "metro",  name: "Take the metro",    icon: "🚇", does: "One train carries hundreds of people, so fewer cars make smoke" },
    { id: "bike",   name: "Walk or bike",      icon: "🚲", does: "Your legs make no smoke at all" },
    { id: "fruit",  name: "Eat local fruit",   icon: "🍎", does: "Fruit grown nearby does not travel far by truck or plane" },
    { id: "sides",  name: "Use both sides",    icon: "📄", does: "Using both sides of the paper means fewer trees are cut" },
    { id: "tap",    name: "Close the tap",     icon: "🚰", does: "Turning off the tap keeps clean water in the rivers" },
    { id: "lights", name: "Lights off",        icon: "💡", does: "Less electricity means power plants burn less fuel" },
    { id: "recycle",name: "Recycle",           icon: "♻️", does: "Old plastic, paper and cans become new things" },
    { id: "bottle", name: "Reusable bottle",   icon: "🥤", does: "One bottle used again and again replaces hundreds of plastic ones" },
    { id: "plate",  name: "Finish your plate", icon: "🍽️", does: "Food you eat is food nobody throws away" },
    { id: "litter", name: "Pick up litter",    icon: "🧤", does: "Rubbish picked up never reaches parks, rivers or the sea" },
    { id: "share",  name: "Share and reuse",   icon: "🤝", does: "Sharing and fixing means fewer new things are made" }
  ],

  // 12 张问题牌（红色）与对照表（Match Guide）
  problems: [
    { id: "air",     name: "Dirty air",         icon: "🌫️", text: "Smoke from cars and factories makes the air hard to breathe.", match: ["tree", "metro", "bike", "fruit"] },
    { id: "forest",  name: "Vanishing forests", icon: "🪓", text: "Too many trees are cut down for wood and paper.",            match: ["tree", "sides"] },
    { id: "water",   name: "Wasted water",      icon: "🚱", text: "Clean water runs down the drain for nothing.",               match: ["tap"] },
    { id: "energy",  name: "Wasted energy",     icon: "🔌", text: "Lights and screens stay on in empty rooms.",                 match: ["lights"] },
    { id: "plastic", name: "Plastic waste",     icon: "🛍️", text: "Bags and bottles are used once and thrown away.",            match: ["recycle", "bottle"] },
    { id: "food",    name: "Food waste",        icon: "🥡", text: "Good food ends up in the bin.",                              match: ["plate"] },
    { id: "traffic", name: "Traffic jam",       icon: "🚗", text: "Streets are full of cars going nowhere.",                    match: ["metro", "bike"] },
    { id: "litter",  name: "Litter",            icon: "🥫", text: "Cans and wrappers lie on the ground.",                       match: ["litter", "recycle"] },
    { id: "ice",     name: "Melting ice",       icon: "🧊", text: "The planet warms up and the ice melts.",                     match: ["lights", "metro", "bike", "tree"] },
    { id: "paper",   name: "Wasted paper",      icon: "🗞️", text: "Sheets are used on one side, then thrown away.",             match: ["sides", "recycle"] },
    { id: "sea",     name: "Sea trash",         icon: "🐢", text: "Plastic floats in the sea and hurts animals.",               match: ["litter", "recycle", "bottle"] },
    { id: "things",  name: "Too many things",   icon: "📦", text: "We buy new things and throw old ones away.",                 match: ["share", "recycle"] }
  ],

  // 6 张事件牌（黄色）
  events: [
    { id: "sunny", name: "Sunny day",         icon: "☀️", text: "Everyone draws one extra card." },
    { id: "rainy", name: "Rainy day",         icon: "🌧️", text: "Swap one card with the teammate on your left." },
    { id: "boost", name: "Team boost",        icon: "🚀", text: "Next Problem: the player may play two Action cards at once." },
    { id: "oops",  name: "Oops, talk it out", icon: "💬", text: "The next wrong card gets one more try." },
    { id: "wind",  name: "Strong wind",       icon: "🌬️", text: "Everyone passes one card to the player on their left." },
    { id: "hero",  name: "Eco hero",          icon: "🦸", text: "Take any Action card you want from the draw pile." }
  ],

  // 8 张家庭任务（蓝色）：和小组原稿卡牌、打印版卡牌一致（2026-11-30 同步）
  missions: [
    { icon: "💡", name: "Lights-off week", text: "Turn off the lights when you leave a room, all week." },
    { icon: "🚿", name: "Short shower", text: "Take a shower of 5 minutes or less." },
    { icon: "🥤", name: "Bottle hero", text: "Bring a reusable bottle to school." },
    { icon: "♻️", name: "Sorting team", text: "Sort the trash with your family." },
    { icon: "👣", name: "Car-free trip", text: "Do one trip on foot or by bike." },
    { icon: "🌱", name: "Plant a seed", text: "Grow a plant at home and water it." },
    { icon: "🛍️", name: "Eco shopping", text: "Choose one item with no plastic packaging." },
    { icon: "💬", name: "Teach a friend", text: "Explain one eco action to a friend." }
  ],
  missionsDraft: false
};
