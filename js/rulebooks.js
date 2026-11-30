/* =====================================================================
   第 3 页：规则书（只放组里的 Climate Crew 合作版）
   City Builders（Richard 的规则 2）只在彩蛋里出现：双击 Logo 打开，见 js/egg.js
   卡牌和设施的数字直接读 rules-c.js / rules-b.js，保证和试玩一致
   ===================================================================== */
(function () {
  const C = window.RULES_C, B = window.RULES_B;
  const I = {   // 标题旁的小图标
    goal: '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#FFC21A"/><circle cx="15" cy="15" r="7" fill="#fff"/><circle cx="15" cy="15" r="3" fill="#FF6B4A"/></svg>',
    box: '<svg viewBox="0 0 30 30"><rect x="4" y="9" width="22" height="16" rx="3" fill="#FFC21A"/><rect x="4" y="9" width="22" height="5" rx="2" fill="#E5A800"/></svg>',
    cards: '<svg viewBox="0 0 30 30"><rect x="5" y="6" width="12" height="18" rx="2" fill="#fff" stroke="#FF6B4A" stroke-width="2.5" transform="rotate(-10 11 15)"/><rect x="13" y="6" width="12" height="18" rx="2" fill="#fff" stroke="#3FB86A" stroke-width="2.5" transform="rotate(8 19 15)"/></svg>',
    turn: '<svg viewBox="0 0 30 30"><path d="M15 4 a11 11 0 1 1 -10 6" fill="none" stroke="#7CC4F2" stroke-width="4" stroke-linecap="round"/><path d="M2 6 l4 6 5 -5z" fill="#7CC4F2"/></svg>',
    score: '<svg viewBox="0 0 30 30"><path d="M15 3 l3.5 7.5 8 1 -6 5.5 1.6 8 -7.1 -4 -7.1 4 1.6 -8 -6 -5.5 8 -1z" fill="#FFC21A"/></svg>',
    flag: '<svg viewBox="0 0 30 30"><rect x="6" y="4" width="3" height="23" rx="1.5" fill="#494949"/><path d="M9 5 h15 l-4 5 4 5 h-15z" fill="#3FB86A"/></svg>',
    city: '<svg viewBox="0 0 30 30"><rect x="4" y="12" width="7" height="14" fill="#7CC4F2"/><rect x="12" y="5" width="8" height="21" fill="#494949"/><rect x="21" y="14" width="6" height="12" fill="#FF6B4A"/><rect x="14" y="9" width="2" height="2" fill="#FFC21A"/><rect x="17" y="14" width="2" height="2" fill="#FFC21A"/></svg>',
    smoke: '<svg viewBox="0 0 30 30"><rect x="9" y="14" width="7" height="13" fill="#494949"/><circle cx="14" cy="9" r="4" fill="#A9A396"/><circle cx="20" cy="5" r="3" fill="#C9C3B4"/></svg>',
    storm: '<svg viewBox="0 0 30 30"><path d="M8 17 a6 6 0 0 1 2 -11 a8 8 0 0 1 14 3 a5 5 0 0 1 -1 8z" fill="#7CC4F2"/><path d="M15 17 l-3 6 h4 l-2 5" fill="none" stroke="#FFC21A" stroke-width="2.5" stroke-linejoin="round"/></svg>',
    help: '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#3FB86A"/><path d="M11.5 12 a3.5 3.5 0 1 1 5 3 c-1.3 .7 -1.5 1.4 -1.5 2.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="15" cy="21.5" r="1.6" fill="#fff"/></svg>'
  };
  const doodle = '<svg class="doodle" viewBox="0 0 120 24" aria-hidden="true"><path d="M2 12 C14 2 22 22 34 12 S54 2 66 12 S86 22 98 12 S114 4 118 12" fill="none" stroke="#FFC21A" stroke-width="3" stroke-linecap="round"/></svg>';
  const h = (icon, t) => '<h4>' + I[icon] + t + '</h4>';

  /* ---------------- Version C ---------------- */
  const AC = Object.fromEntries(C.actions.map(x => [x.id, x]));
  const guideRows = C.problems.map(p => '<tr><td>' + p.icon + ' ' + p.name + '</td><td>' + p.match.map(m => AC[m].icon + ' ' + AC[m].name).join(", ") + '</td></tr>').join("");
  const evRows = C.events.map(e => '<li><b>' + e.icon + ' ' + e.name + '</b>: ' + e.text + '</li>').join("");
  const ruleC = '<div class="rb on" id="rules-c">' +
    '<div class="rb-cover"><div><h3>Climate Crew</h3><p>Everyone plays on the same team. Each Problem card shows a problem of the planet. Your team looks for the Action card that solves it.</p></div>' +
    '<div class="rb-stats"><div><b>' + C.players + '</b><span>players</span></div><div><b>' + C.age + '</b><span>ages</span></div><div><b>≈20</b><span>minutes</span></div></div></div>' +
    '<div class="rb-cols">' +
    '<section>' + h("box", "What is in the box") + '<ul><li><b>12 Problem cards</b> (red): a problem of the planet, like dirty air.</li><li><b>36 Action cards</b> (green): 12 good habits, 3 of each.</li><li><b>6 Event cards</b> (yellow): small surprises.</li><li><b>8 Home mission cards</b> (blue): a challenge to do at home.</li></ul></section>' +
    '<section>' + h("goal", "Setup") + '<ol><li>Shuffle the Problem cards face down in the middle.</li><li>Shuffle the Action cards and deal <b>' + C.handSize + '</b> to each player. The rest is the draw pile.</li><li>Shuffle the Event cards face down next to the Problems.</li><li>Keep the Home missions aside. Make two piles: Solved and Unsolved.</li><li>The youngest player starts.</li></ol></section>' +
    '<section>' + h("turn", "Your turn in four steps") + '<ol><li><b>Flip a Problem</b> and read it aloud.</li><li><b>Talk as a team.</b> Everyone may say or show what they hold.</li><li><b>Play one Action card</b> from your hand.</li><li><b>Check the Match Guide.</b> Right: the Problem goes to Solved. Wrong: read why, then <b>the player on your left</b> tries once with one of their cards. Still wrong: the Problem goes to Unsolved.</li></ol><p>Everyone draws back up to ' + C.handSize + ' cards. The player on the left goes next. If the draw pile runs out, shuffle the played cards into a new one.</p></section>' +
    '<section>' + h("storm", "Events") + '<p>After every <b>' + C.eventEvery + ' Problems</b> (solved or not), flip an Event card and do what it says.</p><ul>' + evRows + '</ul></section>' +
    '<section>' + h("flag", "Win or lose together") + '<p><b>' + C.winAt + ' Problems solved:</b> the team wins. Each player takes a Home mission and does it during the week.</p><p><b>' + C.loseAt + ' Problems unsolved:</b> the team loses. Read the Match Guide together and play again.</p><p class="tiny">There are only 12 Problems, so every game ends with a win or a loss.</p></section>' +
    '<section>' + h("help", "Why the player on the left?") + '<p class="note">So the game stays just as hard with 2 players as with 6. We tested this in 20,000 computer games per table size and will check it with children.</p></section>' +
    '<div class="wide">' + doodle + '<table><thead><tr><th>Problem</th><th>Action cards that match</th></tr></thead><tbody>' + guideRows + '</tbody></table></div>' +
    '</div></div>';

  /* ---------------- Version B ---------------- */
  const facRows = B.facilities.map(f => {
    const sh = f.shields ? Object.keys(f.shields).map(k => k + " " + f.shields[k]).join(", ") : f.recycle ? "removes 1 smoke / round" : "—";
    return '<tr><td>' + f.icon + ' ' + f.name + '</td><td>' + f.cls + '</td><td class="num">' + f.cost + '</td><td class="num">+' + f.pro + '</td><td class="num">+' + f.gold + '</td><td class="num">' + f.emit + '</td><td>' + sh + '</td></tr>';
  }).join("");
  const guides = B.cities.map(c => '<li><b>' + c.name + '</b> (' + c.style.toLowerCase() + '): ' + c.guide.map(g => g === "save" ? "save" : B.facilities.find(f => f.id === g).name).join(" → ") + '</li>').join("");
  const ruleB = '<div class="rb" id="rules-b">' +
    '<div class="rb-cover"><div><h3>City Builders</h3><p class="tiny">Starter box “The First Decade”</p><p>Each of you runs a city. Build facilities to make it prosper, but every factory sends smoke into the same sky. The more smoke, the harsher the disasters.</p></div>' +
    '<div class="rb-stats"><div><b>3–4</b><span>cities</span></div><div><b>8</b><span>rounds</span></div><div><b>≈45</b><span>minutes</span></div></div></div>' +
    '<div class="rb-cols">' +
    '<section>' + h("goal", "Goal") + '<p>After round 8, the city with the highest <b>prosperity minus smoke penalty</b> wins. On a tie, the city with less smoke wins.</p></section>' +
    '<section>' + h("box", "Setup (3 minutes)") + '<ul><li>Each player takes a city and its starter guide: prosperity 2, gold 6, smoke 0.</li><li>Lay out the 7 facility piles as the market.</li><li>Shuffle only the stage 1 event deck. Keep the level 2 and level 3 disasters aside.</li><li>Put the climate track marker on 0.</li></ul><p>You also need coins or beans for gold, and small black objects for smoke tokens.</p></section>' +
    '<section>' + h("turn", "Each round in four steps") + '<ol><li><b>Produce.</b> Each facility gives prosperity and gold, and adds its smoke tokens to your city and the shared climate track. Take 2 gold tax (not in the red zone).</li><li><b>Climate check.</b> Track at 24: shuffle in the level 2 disasters. At 42: level 3.</li><li><b>Event.</b> Flip one event and resolve it at once. A disaster costs every city the printed prosperity, minus 1 per matching shield, plus 1 in the yellow or red zone.</li><li><b>Act.</b> Lowest prosperity goes first. Do one thing: <b>build</b> (pay, place a facility, you may remove one first for free) or <b>save</b> (+1 gold).</li></ol></section>' +
    '<section>' + h("smoke", "Two limits") + '<ul><li><b>Slots:</b> up to 3 facilities at prosperity 15 or less, up to 5 from 16.</li><li><b>Your zone</b> depends on your own smoke: 0–5 green, 6–11 yellow, 12+ red. A Recycling Center removes 1 smoke each round.</li></ul></section>' +
    '<section>' + h("flag", "End and scoring") + '<p>The game ends after round 8, or when half the cities reach 30 prosperity. Score = prosperity − zone penalty (green 0, yellow 3, red 6).</p></section>' +
    '<section>' + h("storm", "Events") + '<p><b>Stage 1</b> (9 cards): Flood, Heatwave, 2 × Calm Year, 2 × Climate Summit, Tech Breakthrough, International Aid, Public Protest.</p><p><b>Level 2</b> (at 24): Great Flood, Severe Heatwave, Drought, Storm, each −3. Cities without a matching shield lose their best facility’s production next round.</p><p><b>Level 3</b> (at 42): 2 × Super Typhoon, 2 × Extreme Heatwave, Mega Drought, Mega Flood, each −4.</p></section>' +
    '<section>' + h("city", "Starter guides (rounds 1–3)") + '<ul>' + guides + '</ul><p>Like Wingspan’s swift-start: follow the guide for three rounds, then decide for yourself.</p></section>' +
    '<section>' + h("help", "New players often ask") + '<p><b>What is wrong with smoke?</b> Three things: your own zone gets worse, disasters get stronger for everyone, and you lose points at the end.</p><p><b>Why do I go first?</b> The poorest city picks first. It is a catch-up rule.</p></section>' +
    '<div class="wide">' + doodle + '<table><thead><tr><th>Facility</th><th>Type</th><th class="num">Cost</th><th class="num">Prosperity</th><th class="num">Gold</th><th class="num">Smoke</th><th>Shield</th></tr></thead><tbody>' + facRows + '</tbody></table></div>' +
    '<div class="wide note">This starter box leaves out negotiation and policy cards. Game 2 adds policies; game 3 adds negotiation and becomes the full game. Known issue under test: a city that builds only coal plants wins too often.</div>' +
    '</div></div>';

  document.getElementById("book").innerHTML = ruleC;
  document.getElementById("bookB").innerHTML = ruleB.replace('class="rb"', 'class="rb on"');
})();
