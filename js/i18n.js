/* =====================================================================
   i18n · English / Français for the Climate Crew site
   ---------------------------------------------------------------------
   How it works (see docs/cashflow_学习文档.md, section "French"):
   1. The language is read from localStorage "cc-lang" (default "en").
   2. In French, the card data in window.RULES_C is replaced by French
      names and texts BEFORE the other scripts use it, so every sentence
      built from card names is already French.
   3. Every other piece of text is translated where it appears:
      - at start, all text nodes and alt / aria-label / title attributes;
      - afterwards, a MutationObserver translates text the game adds.
      Each text node is looked up in FR (exact sentence) or in PATTERNS
      (sentences with numbers or names).
   4. The easter egg (#city-builders) stays in English on purpose.
   Switching language saves the choice and reloads the page.
   French text: machine-made by Claude, to be checked by a French-speaking
   team member before relying on it.
   ===================================================================== */
(function () {
  "use strict";
  var LANG = "en";
  try { LANG = localStorage.getItem("cc-lang") === "fr" ? "fr" : "en"; } catch (e) { /* storage blocked */ }
  window.CC_LANG = LANG;
  document.documentElement.lang = LANG;

  // ---------- language button (in the nav, before "Play now") ----------
  function addButton() {
    var nav = document.getElementById("nav"); if (!nav || document.getElementById("langBtn")) return;
    var b = document.createElement("button");
    b.id = "langBtn"; b.type = "button"; b.className = "lang-btn";
    b.textContent = LANG === "fr" ? "EN" : "FR";
    b.setAttribute("aria-label", LANG === "fr" ? "Switch to English" : "Passer en français");
    b.setAttribute("data-noi18n", "");
    b.addEventListener("click", function () {
      try { localStorage.setItem("cc-lang", LANG === "fr" ? "en" : "fr"); } catch (e) { /* ignore */ }
      location.reload();
    });
    var cta = nav.querySelector(".nav-cta"); nav.insertBefore(b, cta || null);
  }

  if (LANG !== "fr") { addButton(); return; }

  // ---------- 1. card data ----------
  var CARDS = {
    actions: {
      tree: ["Planter un arbre", "Les arbres nettoient l’air, rafraîchissent la planète et abritent les animaux"],
      metro: ["Prendre le métro", "Un train transporte des centaines de personnes, donc moins de voitures font de la fumée"],
      bike: ["Marcher ou pédaler", "Tes jambes ne font aucune fumée"],
      fruit: ["Manger des fruits locaux", "Les fruits cultivés près de chez toi ne voyagent pas loin en camion ou en avion"],
      sides: ["Utiliser recto verso", "Écrire des deux côtés de la feuille, c’est moins d’arbres coupés"],
      tap: ["Fermer le robinet", "Fermer le robinet garde l’eau propre dans les rivières"],
      lights: ["Éteindre la lumière", "Moins d’électricité, c’est moins de combustible brûlé par les centrales"],
      recycle: ["Recycler", "Le vieux plastique, le papier et les canettes deviennent de nouveaux objets"],
      bottle: ["Gourde réutilisable", "Une gourde utilisée encore et encore remplace des centaines de bouteilles en plastique"],
      plate: ["Finir son assiette", "La nourriture que tu manges, personne ne la jette"],
      litter: ["Ramasser les déchets", "Les déchets ramassés n’arrivent jamais dans les parcs, les rivières ou la mer"],
      share: ["Partager et réutiliser", "Partager et réparer, c’est fabriquer moins d’objets neufs"]
    },
    problems: {
      air: ["Air pollué", "La fumée des voitures et des usines rend l’air difficile à respirer."],
      forest: ["Forêts qui disparaissent", "On coupe trop d’arbres pour le bois et le papier."],
      water: ["Eau gaspillée", "L’eau propre coule dans l’évier pour rien."],
      energy: ["Énergie gaspillée", "Les lumières et les écrans restent allumés dans des pièces vides."],
      plastic: ["Déchets plastiques", "Les sacs et les bouteilles servent une fois, puis on les jette."],
      food: ["Gaspillage alimentaire", "De la bonne nourriture finit à la poubelle."],
      traffic: ["Embouteillage", "Les rues sont pleines de voitures qui n’avancent pas."],
      litter: ["Déchets par terre", "Des canettes et des emballages traînent par terre."],
      ice: ["Fonte des glaces", "La planète se réchauffe et la glace fond."],
      paper: ["Papier gaspillé", "Les feuilles servent d’un seul côté, puis on les jette."],
      sea: ["Déchets en mer", "Le plastique flotte dans la mer et blesse les animaux."],
      things: ["Trop d’objets", "On achète des objets neufs et on jette les anciens."]
    },
    events: {
      sunny: ["Journée ensoleillée", "Tout le monde pioche une carte de plus."],
      rainy: ["Journée de pluie", "Échange une carte avec le coéquipier à ta gauche."],
      boost: ["Coup de pouce", "Problème suivant : le joueur peut jouer deux cartes Action d’un coup."],
      oops: ["Oups, on en parle", "La prochaine mauvaise carte a droit à un essai de plus."],
      wind: ["Vent fort", "Chacun passe une carte au joueur à sa gauche."],
      hero: ["Éco-héros", "Prends dans la pioche la carte Action de ton choix."]
    },
    missions: [
      ["Semaine lumières éteintes", "Éteins la lumière en quittant une pièce, toute la semaine."],
      ["Douche courte", "Prends une douche de 5 minutes ou moins."],
      ["Héros de la gourde", "Apporte une gourde réutilisable à l’école."],
      ["Équipe du tri", "Trie les déchets avec ta famille."],
      ["Trajet sans voiture", "Fais un trajet à pied ou à vélo."],
      ["Planter une graine", "Fais pousser une plante à la maison et arrose-la."],
      ["Courses écolo", "Choisis un article sans emballage plastique."],
      ["Expliquer à un ami", "Explique un geste écolo à un ami."]
    ]
  };
  var R = window.RULES_C;
  if (R) {
    R.actions.forEach(function (a) { var t = CARDS.actions[a.id]; if (t) { a.name = t[0]; a.does = t[1]; } });
    R.problems.forEach(function (p) { var t = CARDS.problems[p.id]; if (t) { p.name = t[0]; p.text = t[1]; } });
    R.events.forEach(function (e) { var t = CARDS.events[e.id]; if (t) { e.name = t[0]; e.text = t[1]; } });
    R.missions.forEach(function (m, i) { var t = CARDS.missions[i]; if (t) { m.name = t[0]; m.text = t[1]; } });
    R.time = "≈20 min";
  }

  // ---------- 2. sentences (exact match, trimmed) ----------
  var FR = {
    // page head
    "Climate Crew · A screen-free card game about climate action": "Climate Crew · Un jeu de cartes sans écran pour agir pour le climat",
    // nav
    "The game": "Le jeu", "Rules": "Règles", "Play": "Jouer", "Pre-order": "Précommande", "Play now": "Jouer",
    "Climate Crew, back to top": "Climate Crew, retour en haut", "Sections": "Sections", "Explore Climate Crew": "Découvrir Climate Crew",
    // hero
    "Meet": "Découvrir", "Read": "Lire", "Try": "Essayer", "The rules": "Les règles", "Play it": "Y jouer",
    "What it is and who it is for": "Ce que c’est et pour qui", "Five minutes to learn": "Cinq minutes pour apprendre",
    "Against the computer": "Contre l’ordinateur", "Pick a card · or scroll": "Choisis une carte · ou fais défiler",
    // intro
    "The problem": "Le problème",
    "Parents want to talk climate with kids, but it is hard": "Les parents veulent parler climat avec leurs enfants, mais c’est difficile",
    "No time.": "Pas le temps.", "Preparing a fun and educational activity takes hours.": "Préparer une activité ludique et éducative prend des heures.",
    "Too many screens.": "Trop d’écrans.", "Keeping children entertained without iPads or TV is a daily challenge.": "Occuper les enfants sans iPad ni télé est un défi quotidien.",
    "Too heavy a topic.": "Un sujet trop lourd.", "Long, complex games overwhelm children.": "Les jeux longs et compliqués dépassent les enfants.",
    "Our answer": "Notre réponse", "A ready-to-play card game, screen-free": "Un jeu de cartes prêt à jouer, sans écran",
    "No preparation, no training, no device.": "Pas de préparation, pas de formation, pas d’appareil.",
    "Product facts": "Le produit en bref", "cards": "cartes", "minutes": "minutes", "players": "joueurs", "years old": "ans", "price": "prix",
    "€14.99": "14,99 €", "Printed on card made from grass and plant leaves.": "Imprimé sur un carton fait d’herbe et de feuilles de plantes.",
    "For families": "Pour les familles", "Something fun to do without screens": "Une activité amusante sans écran",
    "The activity is already prepared, so parents do not have to spend time looking for one or creating one.": "L’activité est déjà prête : les parents n’ont pas à en chercher une ni à en inventer une.",
    "At home": "À la maison", "Actions to apply at home": "Des gestes à appliquer à la maison",
    "Kids work together against pollution and deforestation and discover concrete actions to apply at home.": "Les enfants luttent ensemble contre la pollution et la déforestation, et découvrent des gestes concrets à appliquer à la maison.",
    "Based on interviews with": "D’après des entretiens avec", "16 parents": "16 parents", "and": "et", "5 climate experts": "5 experts du climat",
    "“Finding a card game that is quick to play, educational, and completely keeps my kids away from screens is a huge relief.”": "« Trouver un jeu de cartes rapide, éducatif, qui éloigne complètement mes enfants des écrans, c’est un vrai soulagement. »",
    "“My daughter hears about climate change at school, but she needs simple ideas on what she can actually do herself every day without feeling overwhelmed.”": "« Ma fille entend parler du changement climatique à l’école, mais elle a besoin d’idées simples sur ce qu’elle peut faire elle-même chaque jour, sans se sentir dépassée. »",
    "Marc · parent": "Marc · parent", "Julien · parent, Courbevoie": "Julien · parent, Courbevoie",
    "Problem cards: dirty air, vanishing forests, wasted water, wasted energy, plastic waste, food waste and more.": "Cartes Problème : air pollué, forêts qui disparaissent, eau gaspillée, énergie gaspillée, déchets plastiques, gaspillage alimentaire et plus.",
    "Front of the Climate Crew box: yellow, with a globe, a thermometer and three cards. Ages 6–12, 2–6 players, 20 minutes.": "Face avant de la boîte Climate Crew : jaune, avec un globe, un thermomètre et trois cartes. 6–12 ans, 2–6 joueurs, 20 minutes.",
    "Action cards: plant a tree, close the tap, lights off, take the metro, recycle, reusable bottle and more.": "Cartes Action : planter un arbre, fermer le robinet, éteindre la lumière, prendre le métro, recycler, gourde réutilisable et plus.",
    "Home mission cards and Event cards.": "Cartes Mission à la maison et cartes Événement.",
    // rulebook
    "How to play": "Comment jouer",
    "Everyone plays on the same team. Each Problem card shows a problem of the planet. Your team looks for the Action card that solves it.": "Tout le monde joue dans la même équipe. Chaque carte Problème montre un problème de la planète. Votre équipe cherche la carte Action qui le résout.",
    "ages": "ans", "What is in the box": "Dans la boîte",
    "12 Problem cards": "12 cartes Problème", "(red): a problem of the planet, like dirty air.": "(rouges) : un problème de la planète, comme l’air pollué.",
    "36 Action cards": "36 cartes Action", "(green): 12 good habits, 3 of each.": "(vertes) : 12 bonnes habitudes, 3 de chaque.",
    "6 Event cards": "6 cartes Événement", "(yellow): small surprises.": "(jaunes) : de petites surprises.",
    "8 Home mission cards": "8 cartes Mission à la maison", "(blue): a challenge to do at home.": "(bleues) : un défi à relever à la maison.",
    "Setup": "Mise en place",
    "Shuffle the Problem cards face down in the middle.": "Mélangez les cartes Problème face cachée au milieu.",
    "Shuffle the Action cards and deal": "Mélangez les cartes Action et distribuez-en",
    "to each player. The rest is the draw pile.": "à chaque joueur. Le reste forme la pioche.",
    "Shuffle the Event cards face down next to the Problems.": "Mélangez les cartes Événement face cachée à côté des Problèmes.",
    "Keep the Home missions aside. Make two piles: Solved and Unsolved.": "Mettez les Missions à la maison de côté. Faites deux piles : Résolus et Non résolus.",
    "The youngest player starts.": "Le plus jeune joueur commence.",
    "Your turn in four steps": "Ton tour en quatre étapes",
    "Flip a Problem": "Retourne un Problème", "and read it aloud.": "et lis-le à voix haute.",
    "Talk as a team.": "Parlez en équipe.", "Everyone may say or show what they hold.": "Chacun peut dire ou montrer ce qu’il a en main.",
    "Play one Action card": "Joue une carte Action", "from your hand.": "de ta main.",
    "Check the Match Guide.": "Vérifie le Guide des correspondances.",
    "Right: the Problem goes to Solved. Wrong: read why, then": "Bonne carte : le Problème va dans Résolus. Mauvaise carte : lis pourquoi, puis",
    "the player on your left": "le joueur à ta gauche",
    "tries once with one of their cards. Still wrong: the Problem goes to Unsolved.": "essaie une fois avec une de ses cartes. Toujours faux : le Problème va dans Non résolus.",
    "Everyone draws back up to 4 cards. The player on the left goes next. If the draw pile runs out, shuffle the played cards into a new one.": "Chacun repioche jusqu’à 4 cartes. Le joueur de gauche joue ensuite. Si la pioche est vide, mélangez les cartes jouées pour en faire une nouvelle.",
    "Events": "Événements", "After every": "Après chaque série de",
    "(solved or not), flip an Event card and do what it says.": "(résolus ou non), retourne une carte Événement et fais ce qu’elle dit.",
    "Win or lose together": "Gagner ou perdre ensemble",
    "the team wins. Each player takes a Home mission and does it during the week.": "l’équipe gagne. Chaque joueur prend une Mission à la maison et la réalise dans la semaine.",
    "the team loses. Read the Match Guide together and play again.": "l’équipe perd. Lisez le Guide des correspondances ensemble et rejouez.",
    "There are only 12 Problems, so every game ends with a win or a loss.": "Il n’y a que 12 Problèmes : chaque partie se termine par une victoire ou une défaite.",
    "Why the player on the left?": "Pourquoi le joueur de gauche ?",
    "So the game stays just as hard with 2 players as with 6. We tested this in 20,000 computer games per table size and will check it with children.": "Pour que le jeu reste aussi difficile à 2 qu’à 6. Nous l’avons testé sur 20 000 parties jouées par l’ordinateur pour chaque nombre de joueurs, et nous le vérifierons avec des enfants.",
    "Match Guide": "Guide des correspondances", "Problem": "Problème", "Action cards that match": "Cartes Action qui correspondent",
    // play area
    "Play against the computer.": "Joue contre l’ordinateur.", "Game log": "Journal de partie",
    "Demo: the computer plays every seat.": "Démo : l’ordinateur joue toutes les places.",
    "Play yourself": "Jouer moi-même", "Guided first game": "Première partie guidée", "Watch a demo": "Voir une démo",
    "PROBLEM": "PROBLÈME", "ACTION": "ACTION", "Action": "Action", "Event": "Événement",
    "Solved": "Résolus", "Unsolved": "Non résolus", "Solved!": "Résolu !",
    "Advanced: change the rules": "Avancé : changer les règles",
    "Prototype · playtesting with families": "Prototype · tests avec des familles",
    "Players": "Joueurs", "You sit in seat 1. The computer plays your teammates.": "Tu es à la place 1. L’ordinateur joue tes coéquipiers.",
    "Start game": "Commencer", "Play again": "Rejouer", "Got it": "Compris", "Next": "Suivant", "Play on": "Continuer",
    "You": "Toi", "tries next if wrong": "essaie ensuite si c’est faux", "you try next if wrong": "tu essaies ensuite si c’est faux",
    "🚀 Team boost ready": "🚀 Coup de pouce prêt", "💬 One extra try ready": "💬 Un essai de plus prêt",
    "Not me…": "Pas moi…", "Hmm, no.": "Hum, non.", "Nothing for this one.": "Rien pour celui-là.", "Oh no!": "Oh non !",
    "Team boost!": "Coup de pouce !", "💬 Talk it out: one extra try": "💬 On en parle : un essai de plus",
    "Not this one.": "Pas celle-ci.", "Eco hero: take any Action card from the draw pile.": "Éco-héros : prends dans la pioche la carte Action de ton choix.",
    "⚡ Event:": "⚡ Événement :", "flipped": "a retourné", "→ Solved pile": "→ pile Résolus", "→ Unsolved pile": "→ pile Non résolus",
    "Game over.": "Partie terminée.", "The crew wins!": "L’équipe gagne !", "The crew loses this time.": "L’équipe perd cette fois.",
    "The crew wins! 🎉": "L’équipe gagne ! 🎉", "Read the Match Guide together and play again.": "Lisez le Guide des correspondances ensemble et rejouez.",
    "Draft missions. The team will write the final eight.": "Missions provisoires. L’équipe écrira les huit définitives.",
    "Action pile empty: the discards are shuffled back in": "Pioche Action vide : la défausse est remélangée",
    "Your turn. Click the Action card that solves": "À toi. Clique sur la carte Action qui résout",
    "Your turn.": "À toi.", "Pick a different card.": "Choisis une autre carte.",
    // tutorial
    "Welcome to the crew! In this game": "Bienvenue dans l’équipe ! Dans ce jeu,", "everyone is on the same team": "tout le monde est dans la même équipe",
    ". Solve": ". Résolvez", "8 Problems": "8 Problèmes", "before": "avant que", "slip away.": "ne s’échappent.",
    "This red card is a": "Cette carte rouge est un", ": Dirty air. Read it out loud.": " : Air pollué. Lis-la à voix haute.",
    "Before anyone plays, the team talks. Lina has Take the metro, but it is": "Avant de jouer, l’équipe parle. Lina a Prendre le métro, mais c’est",
    "your": "ton", "turn, so you play from your own hand.": "tour, donc tu joues avec ta propre main.",
    "Which of your cards cleans the air? Cars make smoke, legs don’t. Click": "Laquelle de tes cartes nettoie l’air ? Les voitures font de la fumée, les jambes non. Clique sur",
    "Walk or bike": "Marcher ou pédaler", "Close the tap": "Fermer le robinet", "Take the metro": "Prendre le métro",
    "Now it is Lina’s turn: she is on your left.": "C’est au tour de Lina : elle est à ta gauche.",
    "Right card! The Problem goes to the": "Bonne carte ! Le Problème va dans la pile", "pile. Then everyone draws back up to 4 cards.": ". Ensuite, chacun repioche jusqu’à 4 cartes.",
    "Solved together. That is the whole idea: one wrong card is not the end.": "Résolu ensemble. C’est tout le principe : une mauvaise carte n’est pas la fin.",
    "Wrong card. Read why:": "Mauvaise carte. Lis pourquoi :", "When a card is wrong,": "Quand une carte est fausse,",
    "the player on the left gets one try": "le joueur de gauche a droit à un essai", ". Theo’s left is you!": ". À gauche de Theo, c’est toi !",
    "Wasted water needs": "Eau gaspillée demande", ". Click it.": ". Clique dessus.",
    "That’s everything. Keep going as a team. The Match Guide is in the rules if you get stuck.": "C’est tout. Continuez en équipe. Le Guide des correspondances est dans les règles si vous bloquez.",
    // lab
    "Hand size": "Cartes en main", "Solved to win": "Résolus pour gagner", "Unsolved to lose": "Non résolus pour perdre",
    "Second try by": "Deuxième essai par", "nobody": "personne", "same player": "le même joueur", "left teammate": "le coéquipier de gauche", "any teammate": "n’importe quel coéquipier",
    "Event every … Problems": "Événement tous les … Problèmes", "Kids’ mistakes (%)": "Erreurs des enfants (%)",
    "Reset": "Réinitialiser", "Simulate 2,000 games": "Simuler 2 000 parties", "Simulating…": "Simulation…",
    // pre-order + footer
    "Coming to Ulule": "Bientôt sur Ulule", "February–March 2027": "Février–mars 2027",
    "If the goal is not reached, nobody is charged and we do not print.": "Si l’objectif n’est pas atteint, personne n’est débité et nous n’imprimons pas.",
    "Link coming soon": "Lien bientôt disponible", "Copy link to share": "Copier le lien à partager",
    "Website code written with AI assistance (Claude); all product text comes from the team’s own assignments.": "Code du site écrit avec l’aide de l’IA (Claude) ; tous les textes sur le produit viennent des travaux de l’équipe. Traduction française faite par l’IA.",
    "Link copied": "Lien copié", "Copied!": "Copié !"
  };
  // ---------- 3. sentences with numbers or names ----------
  var MODES = { play: "partie", tutorial: "tutoriel", demo: "démo" };
  function ver(v) { return v === "standard" ? "standard" : v.replace(/^your changes \((.*)\)$/, "vos modifications ($1)"); }
  var PATTERNS = [
    [/^(\d+) left$/, "$1 restantes"],
    [/^Solved (\d+) \/ (\d+)$/, "Résolus $1 / $2"],
    [/^Unsolved (\d+) \/ (\d+)$/, "Non résolus $1 / $2"],
    [/^🂠 (\d+) cards$/, "🂠 $1 cartes"],
    [/^· (\d+) cards( ·)?$/, "· $1 cartes$2"],
    [/^(\d+) players$/, "$1 joueurs"],
    [/^(\d+)% wins$/, "$1 % de victoires"],
    [/^(\d+(?:\.\d+)?) Problems$/, "$1 Problèmes"],
    [/^(\d+) Problems solved:$/, "$1 Problèmes résolus :"],
    [/^(\d+) Problems unsolved:$/, "$1 Problèmes non résolus :"],
    [/^(\d+) Problems solved\. Everyone takes a Home mission for this week:$/, "$1 Problèmes résolus. Chacun prend une Mission à la maison pour cette semaine :"],
    [/^(\d+) Problems got away$/, "$1 Problèmes se sont échappés"],
    [/^Every (\d+) Problems, flip an$/, "Tous les $1 Problèmes, retourne une carte"],
    [/^card\. (.*)$/, ". $1"],
    [/^played (.+) ([✔✘])$/, "a joué $1 $2"],
    [/^I have (.+)!$/, "J’ai $1 !"],
    [/^(.+) took (.+)$/, "$1 a pris $2"],
    [/^(.+)'s card was wrong\. You sit on the left, so you try\. Click the Action card that solves$/, "La carte de $1 était fausse. Tu es à sa gauche, donc c’est à toi. Clique sur la carte Action qui résout"],
    [/^Rainy day: pick a card to swap with (.+)\.$/, "Journée de pluie : choisis une carte à échanger avec $1."],
    [/^Strong wind: pick a card to pass to (.+)\.$/, "Vent fort : choisis une carte à passer à $1."],
    [/^(.+) Team boost: pick card (\d) of 2\.$/, function (m, a, k) { return tr(a) + " Coup de pouce : choisis la carte " + k + " sur 2."; }],
    [/^(.+)'s card was wrong\. You sit on the left, so you try\.$/, "La carte de $1 était fausse. Tu es à sa gauche, donc c’est à toi."],
    [/^: (.+)\. It does not fix (.+)\.$/, " : $1. Cela ne règle pas « $2 »."],
    [/^Rules: (.+)$/, function (m, v) { return "Règles : " + ver(v); }],
    [/^Rules in the next game: (.+)$/, function (m, v) { return "Règles de la prochaine partie : " + ver(v); }],
    [/^New game · (\w+) · rules (.+) · (\d+) players$/, function (m, mode, v, n) { return "Nouvelle " + (MODES[mode] || mode) + " · règles " + ver(v) + " · " + n + " joueurs"; }],
    [/^Everyone plays on the same team\. Flip a Problem, talk, play the Action card that solves it\. Solve (\d+) before (\d+) get away\.$/, "Tout le monde joue dans la même équipe. Retourne un Problème, parlez, joue la carte Action qui le résout. Résolvez-en $1 avant que $2 ne s’échappent."],
    [/^Each row: ([\d,]+) games played by the computer with these rules\. Target: 60–75% wins, the same for every table size\.$/, function (m, n) { return "Chaque ligne : " + n.replace(/,/g, " ") + " parties jouées par l’ordinateur avec ces règles. Objectif : 60–75 % de victoires, pour tous les nombres de joueurs."; }]
  ];

  function tr(s) {
    var core = s.trim(); if (!core) return s;
    var out = null;
    if (Object.prototype.hasOwnProperty.call(FR, core)) out = FR[core];
    else for (var i = 0; i < PATTERNS.length; i++) { if (PATTERNS[i][0].test(core)) { out = core.replace(PATTERNS[i][0], PATTERNS[i][1]); break; } }
    if (out === null) return s;
    var lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0];
    return lead + out + tail;
  }
  window.ccT = tr;

  function skip(n) {
    for (var e = n.nodeType === 1 ? n : n.parentElement; e; e = e.parentElement) {
      if (e.id === "city-builders" || e.hasAttribute && e.hasAttribute("data-noi18n") || /^(SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName)) return true;
    }
    return false;
  }
  var ATTRS = ["alt", "aria-label", "title", "placeholder"];
  function doText(n) { if (skip(n)) return; var v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; }
  function doEl(el) {
    if (skip(el)) return;
    ATTRS.forEach(function (a) { var v = el.getAttribute && el.getAttribute(a); if (v) { var t = tr(v); if (t !== v) el.setAttribute(a, t); } });
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) doText(n);
      else if (!skip(n)) ATTRS.forEach(function (a) { var v = n.getAttribute(a); if (v) { var t = tr(v); if (t !== v) n.setAttribute(a, t); } });
    }
  }
  function start() {
    document.title = tr(document.title);
    addButton();
    doEl(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") doText(m.target);
        else m.addedNodes.forEach(function (n) { if (n.nodeType === 3) doText(n); else if (n.nodeType === 1) doEl(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
