/* cashflow.exe · English / Français / 中文.
 * The English text is the key; FR and ZH hold the translations. L("text") returns the text in the current language.
 * The choice is saved in localStorage "cc-lang" (shared with the Climate Crew site, which shows English for "zh").
 * French and Chinese: machine-made by Claude, to be checked before relying on them.
 */
(function () {
  "use strict";
  var lang = "en";
  try { var v = localStorage.getItem("cc-lang"); lang = v === "fr" || v === "zh" ? v : "en"; } catch (e) { /* storage blocked */ }

  // [English, Français, 中文]
  var T = [
    ["Climate Crew colours", "Couleurs Climate Crew", "Climate Crew 配色"], ["> hacker mode", "> mode hacker", "> 黑客模式"],
    ["Cash-flow calculator", "Calculateur de trésorerie", "现金流计算器"],
    ["CASHFLOW.EXE // MG11 // cash-flow calculator v2.2 for every MG11 team — edits stay in this browser", "CASHFLOW.EXE // MG11 // calculateur de trésorerie v2.2 pour toutes les équipes MG11 — vos modifications restent dans ce navigateur", "CASHFLOW.EXE // MG11 // 现金流计算器 v2.2，适用于所有 MG11 小组 —— 修改只保存在这个浏览器里"],
    ["> PARAMETERS", "> PARAMÈTRES", "> 参数"], ["> OUTPUT", "> RÉSULTATS", "> 结果"],
    ["[plans]", "[plans]", "[方案]"], ["+ NEW PLAN (wizard)", "+ NOUVEAU PLAN (assistant)", "+ 新建方案（向导）"], ["plan", "plan", "方案"], ["name", "nom", "名称"],
    ["name for SAVE AS / RENAME", "nom pour ENREGISTRER SOUS / RENOMMER", "另存为 / 重命名时用的名称"],
    ["LOAD", "CHARGER", "载入"], ["SAVE", "ENREGISTRER", "保存"], ["SAVE AS", "ENREGISTRER SOUS", "另存为"], ["RENAME", "RENOMMER", "重命名"], ["DELETE", "SUPPRIMER", "删除"],
    ["EXPORT .json", "EXPORTER .json", "导出 .json"], ["IMPORT .json", "IMPORTER .json", "导入 .json"],
    ["> EXPORT .xlsx (course template)", "> EXPORTER .xlsx (modèle du cours)", "> 导出 .xlsx（课程模板）"],
    ["The Excel file always uses the English course template.", "Le fichier Excel utilise toujours le modèle du cours, en anglais.", "导出的 Excel 一律使用英文课程模板。"],
    ["closing cash · year 1", "trésorerie de fin de mois · année 1", "每月月末现金 · 第1年"], ["cash flow forecast · monthly (Y1)", "plan de trésorerie · mensuel (A1)", "现金流预测 · 按月（第1年）"],
    ["cash flow forecast · Y1–Y3", "plan de trésorerie · A1–A3", "现金流预测 · 第1–3年"], ["income statement · Y1–Y3", "compte de résultat · A1–A3", "利润表 · 第1–3年"],
    ["command line", "ligne de commande", "命令行"], ["type help", "tapez help", "输入 help"],
    ["Made by the Climate Crew team (MG11 BS2 T4). Code written with AI assistance (Claude). Check every number before you hand it in.", "Fait par l’équipe Climate Crew (MG11 BS2 T4). Code écrit avec l’aide de l’IA (Claude). Vérifiez chaque chiffre avant de rendre votre travail. Traduction faite par l’IA.", "由 Climate Crew 小组（MG11 BS2 T4）制作，代码在 AI（Claude）协助下编写。提交前请核对每一个数字。翻译由 AI 完成。"],
    // modules + sections
    ["[company + modules]", "[entreprise + modules]", "[公司 + 模块]"], ["company / project name", "nom de l’entreprise / du projet", "公司 / 项目名称"],
    ["seminar group + team (file name, e.g. BS2 T4)", "groupe de séminaire + équipe (nom du fichier, ex. BS2 T4)", "研讨班 + 组号（用于文件名，例如 BS2 T4）"],
    ["Tick the parts of your business. Unticked parts are not counted.", "Cochez les parties de votre activité. Les parties non cochées ne sont pas comptées.", "勾选你们业务包含的部分。没勾选的部分不参与计算。"],
    ["products", "produits", "产品"], ["sales channels", "canaux de vente", "销售渠道"], ["sales events", "événements de vente", "销售活动"], ["stock purchases", "achats de stock", "采购 / 生产批次"],
    ["pre-sale fee", "commission de prévente", "预售手续费"], ["services + custom revenue", "services + revenus personnalisés", "服务 + 自定义收入"], ["subscriptions", "abonnements", "订阅"],
    ["staff", "personnel", "员工"], ["fixed monthly costs", "coûts fixes mensuels", "每月固定成本"], ["one-off + other items", "ponctuels + autres postes", "一次性 + 其他项目"], ["financing", "financement", "融资"],
    ["monthly units", "ventes mois par mois", "逐月销量"], ["taxes + settings", "impôts + réglages", "税务 + 设置"],
    ["[products]", "[produits]", "[产品]"], ["[sales channels]", "[canaux de vente]", "[销售渠道]"], ["[sales events]", "[événements de vente]", "[销售活动]"],
    ["[stock purchases]", "[achats de stock]", "[采购 / 生产批次]"], ["[services + custom revenue]", "[services + revenus personnalisés]", "[服务 + 自定义收入]"],
    ["[subscriptions]", "[abonnements]", "[订阅]"], ["[staff]", "[personnel]", "[员工]"], ["[fixed monthly costs]", "[coûts fixes mensuels]", "[每月固定成本]"],
    ["[one-off + other items]", "[ponctuels + autres postes]", "[一次性 + 其他项目]"], ["[financing]", "[financement]", "[融资]"],
    ["[pre-sale fee]", "[commission de prévente]", "[预售手续费]"], ["[monthly units · Y1]", "[ventes mois par mois · A1]", "[逐月销量 · 第1年]"], ["[taxes + settings]", "[impôts + réglages]", "[税务 + 设置]"],
    ["What you sell. Price is what the customer pays.", "Ce que vous vendez. Le prix est ce que paie le client.", "你们卖什么。价格指顾客实际支付的金额。"],
    ["Where each product is sold, how many per month and what the platform takes.", "Où chaque produit est vendu, combien par mois et ce que prend la plateforme.", "每个产品在哪里卖、每月卖多少、平台抽多少。"],
    ["One-month sales such as markets or fairs.", "Ventes sur un mois, comme des marchés ou des salons.", "只在某一个月发生的销售，例如集市或展会。"],
    ["Production or print runs: paid when ordered.", "Production ou impression : payée à la commande.", "生产或印刷批次：下单时付款。"],
    ["Anything you sell by the hour, client, ticket, class… Name the unit yourself.", "Tout ce que vous vendez à l’heure, au client, au billet, au cours… Nommez l’unité vous-même.", "按小时、客户、门票、课程等计费的收入，单位名称自己填。"],
    ["Subscribers each month = last month × (1 − churn) + new subscribers.", "Abonnés chaque mois = mois précédent × (1 − désabonnement) + nouveaux abonnés.", "每月订阅人数 = 上月人数 ×（1 − 流失率）+ 新增人数。"],
    ["Gross pay × people × (1 + employer charges). Unpaid founders: leave at 0.", "Salaire brut × personnes × (1 + charges patronales). Fondateurs non payés : laissez 0.", "税前工资 × 人数 ×（1 + 雇主社保比例）。不领工资的创始人填 0。"],
    ["Rent, insurance, software, phone… paid every month.", "Loyer, assurance, logiciels, téléphone… payés chaque mois.", "房租、保险、软件、电话等每月都要付的费用。"],
    ["Anything else: once, every year or every month. Rows marked (in) are money coming in.", "Tout le reste : une fois, chaque année ou chaque mois. Les lignes marquées (entrée) sont de l’argent qui rentre.", "其他任何项目：一次、每年或每月。标 (流入) 的是收到的钱。"],
    ["Loans are paid back monthly (interest + capital). Equity, grants and crowdfunding donations are money in.", "Les prêts sont remboursés chaque mois (intérêts + capital). Apports, subventions et dons de financement participatif sont des entrées.", "贷款按月还本付息。股东投入、补助和众筹捐款都算现金流入。"],
    ["Pre-orders are part of your normal sales. Only the platform fee (e.g. Ulule 8%) is added as a cost.", "Les précommandes font partie de vos ventes normales. Seule la commission de la plateforme (ex. Ulule 8 %) est ajoutée comme coût.", "预售算在正常销量里，只把平台手续费（如 Ulule 8%）记为成本。"],
    ["Empty cell = the line's units/month. Seasonality here also applies to Y2 and Y3 growth.", "Case vide = ventes/mois de la ligne. Cette saisonnalité s’applique aussi à la croissance des années 2 et 3.", "空格 = 用该行的每月销量。这里的季节性也会用于第2、3年的增长。"],
    ["With VAT, enter prices and costs including VAT; the net VAT is paid the next month.", "Avec TVA, saisissez les prix et coûts TTC ; la TVA nette est payée le mois suivant.", "有增值税时，价格和成本都填含税金额；应缴的增值税净额在下个月支付。"],
    // fields
    ["price per unit (€)", "prix par unité (€)", "单价（€）"], ["cost per unit (€)", "coût par unité (€)", "单位成本（€）"], ["product", "produit", "产品"],
    ["units / month", "unités / mois", "每月数量"], ["price (empty = product price)", "prix (vide = prix du produit)", "价格（空 = 用产品价格）"], ["fee (% of price)", "commission (% du prix)", "手续费（价格的 %）"],
    ["fee (€ per unit)", "commission (€ par unité)", "手续费（每件 €）"], ["shipping / fulfilment (€ per unit)", "expédition / logistique (€ par unité)", "运费 / 配送（每件 €）"],
    ["platform subscription (€ / month)", "abonnement plateforme (€ / mois)", "平台月费（€ / 月）"], ["customers pay after (months)", "les clients paient après (mois)", "顾客几个月后付款"],
    ["starts in month (1–36)", "commence au mois (1–36)", "从第几个月开始（1–36）"], ["ends in month (empty = never)", "finit au mois (vide = jamais)", "到第几个月结束（空 = 不结束）"],
    ["Y2 growth (%)", "croissance A2 (%)", "第2年增长（%）"], ["Y3 growth (%)", "croissance A3 (%)", "第3年增长（%）"],
    ["Y2 per month (empty = growth)", "A2 par mois (vide = croissance)", "第2年每月（空 = 按增长率）"], ["Y3 per month (empty = growth)", "A3 par mois (vide = croissance)", "第3年每月（空 = 按增长率）"],
    ["Y2 units (empty = growth)", "unités A2 (vide = croissance)", "第2年数量（空 = 按增长率）"], ["Y3 units (empty = growth)", "unités A3 (vide = croissance)", "第3年数量（空 = 按增长率）"],
    ["month", "mois", "月份"], ["units sold", "unités vendues", "卖出数量"], ["event costs (€)", "coûts de l’événement (€)", "活动成本（€）"], ["cost row", "ligne de coût", "成本记在哪一行"],
    ["repeat in Y2 + Y3", "répéter en A2 + A3", "第2、3年重复"], ["units", "unités", "数量"], ["cost per unit (empty = product cost)", "coût par unité (vide = coût du produit)", "单位成本（空 = 用产品成本）"],
    ["repeats", "fréquence", "频率"], ["once", "une fois", "一次"], ["every year", "chaque année", "每年"], ["every month", "chaque mois", "每月"], ["year (if once)", "année (si une fois)", "年份（仅一次时）"],
    ["type", "type", "类型"], ["service income", "prestations de services", "服务收入"], ["product sales", "ventes de produits", "产品销售"], ["unit (hours, clients…)", "unité (heures, clients…)", "单位（小时、客户…）"],
    ["variable cost per unit (€)", "coût variable par unité (€)", "每单位可变成本（€）"],
    ["subscribers at start", "abonnés au départ", "初始订阅人数"], ["new subscribers / month", "nouveaux abonnés / mois", "每月新增订阅"], ["churn (% leaving / month)", "désabonnement (% / mois)", "流失率（每月 %）"],
    ["fee (€ / month)", "prix (€ / mois)", "月费（€）"], ["cost per subscriber (€ / month)", "coût par abonné (€ / mois)", "每位订阅者成本（€ / 月）"],
    ["gross pay (€ / month)", "salaire brut (€ / mois)", "税前月薪（€）"], ["people", "personnes", "人数"], ["employer charges (%)", "charges patronales (%)", "雇主社保（%）"], ["yearly raise (%)", "augmentation annuelle (%)", "每年涨薪（%）"],
    ["template row", "ligne du modèle", "模板中的行"], ["amount (€ / month)", "montant (€ / mois)", "金额（€ / 月）"], ["includes VAT", "TTC (TVA incluse)", "含增值税"], ["amount (€)", "montant (€)", "金额（€）"],
    ["loan", "prêt", "贷款"], ["equity / founders", "apport / fondateurs", "股东 / 创始人投入"], ["grant", "subvention", "补助"], ["crowdfunding (donations)", "financement participatif (dons)", "众筹（捐款）"],
    ["received in month (1–36)", "reçu au mois (1–36)", "第几个月到账（1–36）"], ["loan interest (% / year)", "taux du prêt (% / an)", "贷款年利率（%）"], ["loan length (months)", "durée du prêt (mois)", "贷款期限（月）"],
    ["months before repaying", "mois avant de rembourser", "开始还款前的月数"], ["count the fee", "compter la commission", "计入手续费"], ["pre-orders (units)", "précommandes (unités)", "预售数量"],
    ["platform fee (%)", "commission de la plateforme (%)", "平台手续费（%）"], ["fee paid in month (1–36)", "commission payée au mois (1–36)", "第几个月付手续费（1–36）"],
    ["cash at start (€)", "trésorerie de départ (€)", "初始现金（€）"], ["VAT rate (%) · 0 = not charged", "taux de TVA (%) · 0 = non facturée", "增值税率（%）· 0 = 不收"],
    ["micro-entrepreneur levy (% of revenue)", "cotisations micro-entrepreneur (% du CA)", "微型企业社保（营业额的 %）"], ["corporate tax on profit (%)", "impôt sur les sociétés (%)", "企业所得税（%）"],
    ["line", "ligne", "行"], ["(add a product first)", "(ajoutez d’abord un produit)", "（请先添加产品）"],
    // cards
    ["on / off", "activer / désactiver", "开 / 关"], ["remove", "supprimer", "删除"], ["duplicate", "dupliquer", "复制"], ["+ ADD", "+ AJOUTER", "+ 添加"],
    ["product", "produit", "产品"], ["channel", "canal", "渠道"], ["event", "événement", "活动"], ["batch", "lot", "批次"], ["revenue line", "ligne de revenu", "收入项"],
    ["subscription", "abonnement", "订阅"], ["fixed cost", "coût fixe", "固定成本"], ["item", "poste", "项目"], ["funding", "financement", "资金"],
    ["Product", "Produit", "产品"], ["New channel", "Nouveau canal", "新渠道"], ["New event", "Nouvel événement", "新活动"], ["New batch", "Nouveau lot", "新批次"],
    ["New revenue line", "Nouvelle ligne de revenu", "新收入项"], ["New subscription", "Nouvel abonnement", "新订阅"], ["New role", "Nouveau poste", "新岗位"],
    ["New fixed cost", "Nouveau coût fixe", "新固定成本"], ["New item", "Nouveau poste", "新项目"], ["New funding", "Nouveau financement", "新资金"], ["My company", "Mon entreprise", "我的公司"],
    // template rows (pickers)
    ["Purchase of Inventory / Materials", "Achat de stock / matières", "采购存货 / 原材料"], ["Rent", "Loyer", "房租"], ["Salaries & Wages", "Salaires", "工资"],
    ["Marketing & Advertising", "Marketing et publicité", "市场营销与广告"], ["Utilities", "Énergie et services", "水电等公用事业"],
    ["Insurance (cash flow: Miscellaneous)", "Assurance (trésorerie : Divers)", "保险（现金流：杂项）"], ["Equipment Purchases", "Achats d’équipement", "设备购置"],
    ["Direct labour (cash flow: Miscellaneous)", "Main-d’œuvre directe (trésorerie : Divers)", "直接人工（现金流：杂项）"], ["Miscellaneous Expenses", "Dépenses diverses", "杂项支出"],
    ["(in) Loan Proceeds", "(entrée) Emprunt reçu", "(流入) 贷款到账"], ["(in) Owner's Capital Injection", "(entrée) Apport des associés", "(流入) 股东注资"], ["(in) Other Income", "(entrée) Autres revenus", "(流入) 其他收入"],
    // presets
    ["(current, not saved)", "(actuel, non enregistré)", "（当前，未保存）"], ["[example] ", "[exemple] ", "[示例] "], ["[mine] ", "[à moi] ", "[我的] "],
    [" (edited, not saved)", " (modifié, non enregistré)", "（已修改，未保存）"], ["custom", "personnalisé", "自定义"],
    // KPIs
    ["lowest cash", "trésorerie la plus basse", "现金最低点"], ["end of year 1", "fin de l’année 1", "第1年末"], ["end of year 2", "fin de l’année 2", "第2年末"], ["end of year 3", "fin de l’année 3", "第3年末"],
    ["cash", "trésorerie", "现金"], ["year 1 costs", "coûts de l’année 1", "第1年成本"], ["total cash out", "total des sorties", "现金流出合计"],
    ["cash back above 0", "trésorerie repassée au-dessus de 0", "现金回到 0 以上"], ["not within 36 months", "pas dans les 36 mois", "36 个月内没有"],
    // tables
    ["Cash Flow Items (€)", "Postes de trésorerie (€)", "现金流项目（€）"], ["Year 1 Total", "Total année 1", "第1年合计"], ["Opening Cash Balance", "Trésorerie d’ouverture", "期初现金"],
    ["Cash Inflows", "Entrées", "现金流入"], ["- Cash Sales", "- Ventes encaissées", "- 现金销售"], ["- Receipts from Credit Customers", "- Encaissements clients à crédit", "- 赊销回款"],
    ["- Loan Proceeds", "- Emprunt reçu", "- 贷款到账"], ["- Owner's Capital Injection", "- Apport des associés", "- 股东注资"], ["- Other Income", "- Autres revenus", "- 其他收入"],
    ["Total Cash Inflows (A)", "Total des entrées (A)", "现金流入合计（A）"], ["Cash Outflows", "Sorties", "现金流出"], ["- Purchase of Inventory / Materials", "- Achat de stock / matières", "- 采购存货 / 原材料"],
    ["- Rent", "- Loyer", "- 房租"], ["- Salaries & Wages", "- Salaires", "- 工资"], ["- Marketing & Advertising", "- Marketing et publicité", "- 市场营销与广告"], ["- Utilities", "- Énergie et services", "- 水电等公用事业"],
    ["- Loan Repayments", "- Remboursements d’emprunt", "- 贷款还款"], ["- Equipment Purchases", "- Achats d’équipement", "- 设备购置"], ["- Miscellaneous Expenses", "- Dépenses diverses", "- 杂项支出"],
    ["Total Cash Outflows (B)", "Total des sorties (B)", "现金流出合计（B）"], ["Net Cash Flow (A – B)", "Flux net (A – B)", "净现金流（A – B）"], ["Closing Cash Balance", "Trésorerie de clôture", "期末现金"],
    ["Income Statement Items (€)", "Postes du compte de résultat (€)", "利润表项目（€）"], ["Revenue", "Chiffre d’affaires", "收入"], ["- Product Sales", "- Ventes de produits", "- 产品销售"],
    ["- Service Income", "- Prestations de services", "- 服务收入"], ["Total Revenue", "Total chiffre d’affaires", "收入合计"], ["Cost of Goods Sold (COGS)", "Coût des ventes", "销售成本"],
    ["- Raw Materials", "- Matières premières", "- 原材料"], ["- Direct Labour", "- Main-d’œuvre directe", "- 直接人工"], ["Total COGS", "Total coût des ventes", "销售成本合计"],
    ["Gross Profit (Revenue – COGS)", "Marge brute", "毛利"], ["Operating Expenses", "Charges d’exploitation", "营业费用"], ["- Insurance", "- Assurance", "- 保险"],
    ["Total Operating Expenses", "Total charges d’exploitation", "营业费用合计"], ["Operating Profit", "Résultat d’exploitation", "营业利润"], ["Other Income / Expenses", "Autres produits / charges", "其他收入 / 支出"],
    ["Net Profit Before Tax", "Résultat avant impôt", "税前利润"], ["Tax (if applicable)", "Impôt (si applicable)", "所得税（如适用）"], ["Net Profit After Tax", "Résultat net", "税后净利润"],
    // wizard
    ["> NEW CASH-FLOW PLAN", "> NOUVEAU PLAN DE TRÉSORERIE", "> 新建现金流方案"], ["Works for any business. Everything can be changed later.", "Fonctionne pour toute activité. Tout peut être modifié ensuite.", "适用于任何业务，之后所有内容都能改。"],
    ["Pick a look (you can switch any time, top right)", "Choisissez un style (modifiable à tout moment, en haut à droite)", "选一个风格（之后随时可以在右上角切换）"],
    ["> WELCOME BACK", "> CONTENT DE VOUS REVOIR", "> 欢迎回来"], ["> CONTINUE", "> CONTINUER", "> 继续"],
    ["Hacker terminal", "Terminal hacker", "黑客终端"],
    ["What does your business have?", "Qu’y a-t-il dans votre activité ?", "你们的业务包含哪些部分？"],
    ["Physical products (stock, sales channels)", "Produits physiques (stock, canaux de vente)", "实物产品（库存、销售渠道）"], ["Sales events, markets, fairs", "Événements de vente, marchés, salons", "销售活动、集市、展会"],
    ["Pre-sale / crowdfunding pre-orders", "Prévente / précommandes en financement participatif", "预售 / 众筹预订"], ["Services or my own revenue type (hours, clients, tickets…)", "Services ou mon propre type de revenu (heures, clients, billets…)", "服务或自定义收入类型（小时、客户、门票…）"],
    ["Subscriptions", "Abonnements", "订阅"], ["Staff", "Personnel", "员工"], ["Rent and other monthly costs", "Loyer et autres coûts mensuels", "房租和其他每月成本"], ["Loans, investors, grants", "Prêts, investisseurs, subventions", "贷款、投资人、补助"],
    ["> CREATE", "> CRÉER", "> 创建"], ["OPEN THE EXAMPLE (card game)", "OUVRIR L’EXEMPLE (jeu de cartes)", "打开示例（卡牌游戏）"], ["CANCEL", "ANNULER", "取消"],
    // status + CLI
    ["ERROR: ", "ERREUR : ", "错误："], ["Warning: you sell ", "Attention : vous vendez ", "警告：第1年卖出 "], [" units in year 1 but buy only ", " unités en année 1 mais n’en achetez que ", " 件，但只采购了 "],
    ["no preset ", "aucun plan ", "没有方案 "], ["loaded: ", "chargé : ", "已载入："], ["type a name first (field 'name' or: save <name>)", "tapez d’abord un nom (champ « nom » ou : save <nom>)", "请先输入名称（“名称”栏，或输入 save <名称>）"],
    ["Saved ", "Enregistré le ", "保存于 "], ["saved: ", "enregistré : ", "已保存："], ["examples cannot be renamed — use SAVE AS", "les exemples ne peuvent pas être renommés — utilisez ENREGISTRER SOUS", "示例不能重命名 —— 请用“另存为”"],
    ["type the new name in the 'name' field", "tapez le nouveau nom dans le champ « nom »", "请在“名称”栏输入新名称"], ["renamed to ", "renommé en ", "已重命名为 "],
    ["examples cannot be deleted", "les exemples ne peuvent pas être supprimés", "示例不能删除"], ["deleted: ", "supprimé : ", "已删除："], [" (current numbers kept on screen)", " (les chiffres actuels restent à l’écran)", "（当前数字仍保留在屏幕上）"],
    ["created: ", "créé : ", "已创建："], ["exported plans as .json — send it to a teammate, they use IMPORT .json", "plans exportés en .json — envoyez le fichier à un coéquipier, qui utilisera IMPORTER .json", "方案已导出为 .json —— 发给组员，对方用“导入 .json”打开"],
    ["imported ", "importé(s) : ", "已导入 "], [" plan(s). Pick one and LOAD.", " plan(s). Choisissez-en un et CHARGEZ.", " 个方案。选一个后点“载入”。"], ["import failed: ", "échec de l’import : ", "导入失败："],
    ["Excel library not loaded yet — wait a second and retry", "bibliothèque Excel pas encore chargée — attendez une seconde et réessayez", "Excel 组件还没加载完 —— 请稍等一秒再试"],
    ["building workbook…", "création du classeur…", "正在生成工作簿…"], ["exported ", "exporté : ", "已导出："], ["export failed: ", "échec de l’export : ", "导出失败："],
    ["selected ", "sélectionné : ", "已选择："], [" — press LOAD", " — appuyez sur CHARGER", " —— 请点“载入”"], ["type help for commands", "tapez help pour voir les commandes", "输入 help 查看命令"],
    ["> loading engine .......... ok", "> chargement du moteur ..... ok", "> 载入计算引擎 .......... 完成"], ["> loading examples ........ ", "> chargement des exemples .. ", "> 载入示例 .............. "],
    [" found", " trouvés", " 个"], ["> restoring session ....... ", "> reprise de la session .... ", "> 恢复上次进度 .......... "], ["new visitor", "nouvelle visite", "首次访问"], ["> ready. type help", "> prêt. tapez help", "> 就绪。输入 help"],
    ["<- active", "<- actif", "<- 当前"], ["no plan '", "aucun plan « ", "没有方案“"], ["' (try ls)", " » (essayez ls)", "”（试试 ls）"], ["no such field: ", "champ inconnu : ", "没有这个字段："],
    ["usage: set products.1.price 19.99 (see help)", "usage : set products.1.price 19.99 (voir help)", "用法：set products.1.price 19.99（见 help）"],
    ["' is not recognized as an internal or external command. Type help.", " » n’est pas reconnu en tant que commande interne ou externe. Tapez help.", "” 不是内部或外部命令。请输入 help。"],
    ["your plans from the old version were converted to the new format", "vos plans de l’ancienne version ont été convertis au nouveau format", "旧版本的方案已转换为新格式"]
  ];
  var HELP = {
    fr: ["help                        cette liste", "new                         nouveau plan (assistant)", "ls                          lister exemples et plans enregistrés", "load <numéro|nom>           charger un plan",
      "save [nom]                  enregistrer (ou enregistrer sous <nom>)", "set <chemin> <valeur>       ex. set products.1.price 19.99 · set staff.2.count 3 · set settings.vatRate 20",
      "set price|cost|opening|tax|vat|levy <valeur>   raccourcis", "set units <canal#> <n>      unités par mois du canal 1, 2, 3…", "modules                     lister les parties du plan (oui / non)",
      "export                      télécharger le .xlsx (modèle du cours)", "json                        télécharger les plans en .json", "clear                       effacer ce journal"].join("\n"),
    zh: ["help                        显示本列表", "new                         新建方案（向导）", "ls                          列出示例和已保存的方案", "load <编号|名称>             载入方案",
      "save [名称]                  保存（或另存为 <名称>）", "set <路径> <值>               例如 set products.1.price 19.99 · set staff.2.count 3 · set settings.vatRate 20",
      "set price|cost|opening|tax|vat|levy <值>   快捷方式", "set units <渠道编号> <n>      渠道 1、2、3… 的每月销量", "modules                     列出方案包含的部分（开 / 关）",
      "export                      下载 .xlsx（课程模板）", "json                        下载方案 .json 以便分享", "clear                       清空日志"].join("\n")
  };
  var DICT = { fr: {}, zh: {} };
  T.forEach(function (r) { DICT.fr[r[0]] = r[1]; DICT.zh[r[0]] = r[2]; });

  function L(en) {
    if (en === "HELP") return HELP[lang] || "";
    return lang !== "en" && Object.prototype.hasOwnProperty.call(DICT[lang], en) ? DICT[lang][en] : en;
  }
  function applyStatic() {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      if (!el.hasAttribute("data-en")) el.setAttribute("data-en", el.textContent);
      el.textContent = L(el.getAttribute("data-en"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = L(el.getAttribute("data-i18n-ph")); });
    document.querySelectorAll("[data-lang]").forEach(function (b) { var on = b.getAttribute("data-lang") === lang; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  window.CFI18N = {
    L: L, applyStatic: applyStatic,
    get lang() { return lang; },
    set: function (l) { lang = l === "fr" || l === "zh" ? l : "en"; try { localStorage.setItem("cc-lang", lang); } catch (e) { /* ignore */ } applyStatic(); }
  };
})();
