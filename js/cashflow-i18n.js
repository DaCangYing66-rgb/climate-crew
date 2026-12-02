/* cashflow.exe · English / Français.
 * The English text is the key; FR holds the French. L("text") returns the text in the current language.
 * The language choice is shared with the main site (localStorage "cc-lang").
 * French text: machine-made by Claude, to be checked by a French-speaking team member.
 */
(function () {
  "use strict";
  var lang = "en";
  try { lang = localStorage.getItem("cc-lang") === "fr" ? "fr" : "en"; } catch (e) { /* storage blocked */ }

  var FR = {
    // top bar + header
    "Climate Crew colours": "Couleurs Climate Crew", "> hacker mode": "> mode hacker",
    "Cash-flow calculator": "Calculateur de trésorerie",
    "CLIMATE CREW // MG11 BS2 T4 // cash-flow calculator v1.1 — edits stay in this browser": "CLIMATE CREW // MG11 BS2 T4 // calculateur de trésorerie v1.1 — vos modifications restent dans ce navigateur",
    "> PARAMETERS": "> PARAMÈTRES", "> OUTPUT": "> RÉSULTATS",
    "[presets]": "[préréglages]", "active": "actif", "name": "nom", "name for SAVE AS / RENAME": "nom pour ENREGISTRER SOUS / RENOMMER",
    "LOAD": "CHARGER", "SAVE": "ENREGISTRER", "SAVE AS": "ENREGISTRER SOUS", "RENAME": "RENOMMER", "DELETE": "SUPPRIMER",
    "EXPORT .json": "EXPORTER .json", "IMPORT .json": "IMPORTER .json", "RESET TO BP FINAL": "REVENIR AU BP FINAL",
    "[product + print run]": "[produit + impression]", "[pre-sale / ulule]": "[prévente / ulule]", "[sales channels]": "[canaux de vente]",
    "[sales events]": "[événements de vente]", "[costs + other items]": "[coûts + autres postes]", "[monthly units override]": "[ventes mois par mois]",
    "[settings]": "[réglages]", "+ ADD CHANNEL": "+ AJOUTER UN CANAL", "+ ADD EVENT": "+ AJOUTER UN ÉVÉNEMENT", "+ ADD ITEM": "+ AJOUTER UN POSTE",
    "Empty cell = use the channel's units/month. Year 2 and 3 repeat year 1.": "Case vide = ventes/mois du canal. Les années 2 et 3 répètent l’année 1.",
    "> EXPORT .xlsx (course template)": "> EXPORTER .xlsx (modèle du cours)",
    "The Excel file always uses the English course template.": "Le fichier Excel utilise toujours le modèle du cours, en anglais.",
    "closing cash · year 1": "trésorerie de fin de mois · année 1", "cash flow forecast · monthly (Y1)": "plan de trésorerie · mensuel (A1)",
    "cash flow forecast · Y1–Y3": "plan de trésorerie · A1–A3", "income statement · Y1–Y3": "compte de résultat · A1–A3",
    "command line": "ligne de commande", "type help": "tapez help",
    "Website and calculator code written with AI assistance (Claude). Numbers and decisions: Climate Crew team.": "Code du site et du calculateur écrit avec l’aide de l’IA (Claude). Chiffres et décisions : équipe Climate Crew. Traduction française faite par l’IA.",
    // fields
    "price per game (€)": "prix par jeu (€)", "print run Y1 (games)": "impression A1 (jeux)", "print cost per game (€)": "coût d’impression par jeu (€)",
    "print paid in": "impression payée en", "reprint Y2 + Y3 (games/yr)": "réimpression A2 + A3 (jeux/an)",
    "count the fee": "compter la commission", "pre-orders (inside sales)": "précommandes (incluses dans les ventes)", "platform fee (%)": "commission de la plateforme (%)",
    "fee paid in": "commission payée en", "template row": "ligne du modèle",
    "units / month": "jeux / mois", "price (empty = default)": "prix (vide = par défaut)", "fee (% of price)": "commission (% du prix)",
    "fee (€ per game)": "commission (€ par jeu)", "fulfilment (€ per game)": "expédition (€ par jeu)", "subscription (€ / month)": "abonnement (€ / mois)",
    "month": "mois", "games sold": "jeux vendus", "event costs (€)": "coûts de l’événement (€)", "cost row": "ligne de coût", "repeat in Y2 + Y3": "répéter en A2 + A3",
    "amount (€)": "montant (€)", "repeats": "fréquence", "once (Y1 only)": "une fois (A1 seulement)", "every year": "chaque année", "every month": "chaque mois",
    "opening cash M1 (€)": "trésorerie de départ M1 (€)", "corporate tax on profit (%)": "impôt sur les sociétés (%)", "team (file name)": "équipe (nom du fichier)",
    "on / off": "activer / désactiver", "remove": "supprimer", "channel": "canal", "event": "événement", "item": "poste",
    "New channel": "Nouveau canal", "New event": "Nouvel événement", "New item": "Nouveau poste",
    // template rows
    "Purchase of Inventory / Materials": "Achat de stock / matières", "Rent": "Loyer", "Salaries & Wages": "Salaires",
    "Marketing & Advertising": "Marketing et publicité", "Utilities": "Énergie et services", "Loan Repayments": "Remboursements d’emprunt",
    "Equipment Purchases": "Achats d’équipement", "Miscellaneous Expenses": "Dépenses diverses",
    "(in) Loan Proceeds": "(entrée) Emprunt reçu", "(in) Owner's Capital Injection": "(entrée) Apport des associés", "(in) Other Income": "(entrée) Autres revenus",
    // presets + KPIs
    "[built-in] ": "[intégré] ", "[mine] ": "[à moi] ", " (edited, not saved)": " (modifié, non enregistré)", "custom": "personnalisé",
    "lowest cash": "trésorerie la plus basse", "end of year 1": "fin de l’année 1", "end of year 2": "fin de l’année 2", "end of year 3": "fin de l’année 3",
    "cash": "trésorerie", "year 1 costs": "coûts de l’année 1", "total cash out": "total des sorties", "games sold Y1": "jeux vendus A1",
    "sold": "vendus", "printed": "imprimés",
    // tables
    "Cash Flow Items (€)": "Postes de trésorerie (€)", "Year 1 Total": "Total année 1", "Opening Cash Balance": "Trésorerie d’ouverture",
    "Cash Inflows": "Entrées", "- Cash Sales": "- Ventes encaissées", "- Receipts from Credit Customers": "- Encaissements clients à crédit",
    "- Loan Proceeds": "- Emprunt reçu", "- Owner's Capital Injection": "- Apport des associés", "- Other Income": "- Autres revenus",
    "Total Cash Inflows (A)": "Total des entrées (A)", "Cash Outflows": "Sorties", "- Purchase of Inventory / Materials": "- Achat de stock / matières",
    "- Rent": "- Loyer", "- Salaries & Wages": "- Salaires", "- Marketing & Advertising": "- Marketing et publicité", "- Utilities": "- Énergie et services",
    "- Loan Repayments": "- Remboursements d’emprunt", "- Equipment Purchases": "- Achats d’équipement", "- Miscellaneous Expenses": "- Dépenses diverses",
    "Total Cash Outflows (B)": "Total des sorties (B)", "Net Cash Flow (A – B)": "Flux net (A – B)", "Closing Cash Balance": "Trésorerie de clôture",
    "Income Statement Items (€)": "Postes du compte de résultat (€)", "Revenue": "Chiffre d’affaires", "- Product Sales": "- Ventes de produits",
    "- Service Income": "- Prestations de services", "Total Revenue": "Total chiffre d’affaires", "Cost of Goods Sold (COGS)": "Coût des ventes",
    "- Raw Materials": "- Matières premières", "- Direct Labour": "- Main-d’œuvre directe", "Total COGS": "Total coût des ventes",
    "Gross Profit (Revenue – COGS)": "Marge brute", "Operating Expenses": "Charges d’exploitation", "- Insurance": "- Assurance",
    "Total Operating Expenses": "Total charges d’exploitation", "Operating Profit": "Résultat d’exploitation", "Other Income / Expenses": "Autres produits / charges",
    "Net Profit Before Tax": "Résultat avant impôt", "Tax (if applicable)": "Impôt (si applicable)", "Net Profit After Tax": "Résultat net",
    // status + CLI
    "Warning: you sell ": "Attention : vous vendez ", " games but print only ": " jeux mais n’en imprimez que ",
    "no preset ": "aucun préréglage ", "loaded preset: ": "préréglage chargé : ",
    "type a name first (field 'name' or: save <name>)": "tapez d’abord un nom (champ « nom » ou : save <nom>)",
    "saved preset: ": "préréglage enregistré : ", "saved: ": "enregistré : ",
    "built-in presets cannot be renamed — use SAVE AS": "les préréglages intégrés ne peuvent pas être renommés — utilisez ENREGISTRER SOUS",
    "type the new name in the 'name' field": "tapez le nouveau nom dans le champ « nom »", "renamed to ": "renommé en ",
    "built-in presets cannot be deleted": "les préréglages intégrés ne peuvent pas être supprimés",
    "deleted preset: ": "préréglage supprimé : ", " (current numbers kept on screen)": " (les chiffres actuels restent à l’écran)",
    "exported presets as .json — send it to a teammate, they use IMPORT .json": "préréglages exportés en .json — envoyez le fichier à un coéquipier, qui utilisera IMPORTER .json",
    "imported ": "importé(s) : ", " preset(s). Pick one and LOAD.": " préréglage(s). Choisissez-en un et CHARGEZ.", "import failed: ": "échec de l’import : ",
    "Excel library not loaded yet — wait a second and retry": "bibliothèque Excel pas encore chargée — attendez une seconde et réessayez",
    "building workbook…": "création du classeur…", "exported ": "exporté : ", "export failed: ": "échec de l’export : ",
    "ERROR: ": "ERREUR : ", "selected ": "sélectionné : ", " — press LOAD": " — appuyez sur CHARGER",
    "type help for commands": "tapez help pour voir les commandes",
    "> loading engine .......... ok": "> chargement du moteur ..... ok", "> loading presets ......... ": "> chargement des préréglages ",
    " found": " trouvés", "> restoring session ....... ": "> reprise de la session .... ", "edited copy of ": "copie modifiée de ", "> ready. type help": "> prêt. tapez help",
    "<- active": "<- actif", "no channel ": "aucun canal ", "usage: set price 19.99 (see help)": "usage : set price 19.99 (voir help)",
    " / month": " / mois", "no preset '": "aucun préréglage « ", "' (try ls)": " » (essayez ls)",
    "' is not recognized as an internal or external command. Type help.": " » n’est pas reconnu en tant que commande interne ou externe. Tapez help.",
    "HELP": [
      "help                      cette liste",
      "ls                        lister les préréglages",
      "load <numéro|nom>         charger un préréglage",
      "save [nom]                enregistrer (ou enregistrer sous <nom>)",
      "set price|cost|print|reprint|preorders|opening|tax <valeur>",
      "set units <canal#> <n>    jeux par mois pour le canal 1, 2, 3…",
      "export                    télécharger le .xlsx (modèle du cours)",
      "json                      télécharger les préréglages en .json",
      "reset                     revenir au BP final (SAS)",
      "clear                     effacer ce journal"
    ].join("\n"),
    "theme: Climate Crew colours": "thème : couleurs Climate Crew", "theme: hacker": "thème : hacker"
  };

  function L(en) { return lang === "fr" && Object.prototype.hasOwnProperty.call(FR, en) ? FR[en] : en; }
  function applyStatic() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      if (!el.hasAttribute("data-en")) el.setAttribute("data-en", el.textContent);
      el.textContent = L(el.getAttribute("data-en"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = L(el.getAttribute("data-i18n-ph")); });
    var b = document.getElementById("langBtn");
    if (b) { b.textContent = lang === "fr" ? "EN" : "FR"; b.setAttribute("aria-label", lang === "fr" ? "Switch to English" : "Passer en français"); }
  }
  window.CFI18N = {
    L: L, applyStatic: applyStatic,
    get lang() { return lang; },
    toggle: function () { lang = lang === "fr" ? "en" : "fr"; try { localStorage.setItem("cc-lang", lang); } catch (e) { /* ignore */ } applyStatic(); }
  };
})();
