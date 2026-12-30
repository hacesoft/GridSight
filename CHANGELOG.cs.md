# Přehled změn

## 1.2.17 – 2026-12-30

- Doplněn samostatný anglický changelog dle CP21. Sestavení zahrnuje všechny jazykové changelogy beze změny do veřejných zdrojů i obou provozních archivů a ověřuje aktuální verzi a neprázdnost poznámek. Funkce aplikace a databáze zůstávají beze změny.

## 1.2.16 – 2026-12-30

- Opraveno sestavení pro Publisher 0.3.44: veřejný zdrojový výstup má příponu `-full-source.zip`; vstup RAW-SOURCE se při sestavení znovu nevytváří. Kontrola úplnosti veřejných zdrojů a shody provozních archivů. Bez změny funkcí, nastavení nebo databázové migrace.

## 1.2.15 – 2026-12-29

- Automatické pětiminutové obnovení historie zachová poslední platné hodnoty, polohu, rozbalené podrobnosti, kameru a řezy. Nezměněná data se nepřekreslují; při výpadku zůstává původní snímek.
- 3D v čase zobrazuje celé vybrané období bez stránkování. Hodinová měření získává v omezených dávkách, ne dopočtem z denního VRM.
- Spojitá plocha používá i tři dostupné rohy a samostatné měřené buňky. Chybějící hodnoty se nedopočítávají.
- Barevná stupnice s vyznačenou nulou, studené záporné a teplé kladné hodnoty; živý řez Z, posuvné řezy X a Y.
- Samostatné okno se všemi ovládacími prvky a exportem do PNG, SVG a schránky. Bez migrace.

## 1.2.14 – 2026-12-28

- V grafu 3D v čase lze přepnout původní sloupce a spojitou barevnou plochu. Skutečné kalendářní body se propojí pouze tam, kde existují potřebná sousední měření; mezery ani opakovaný čas se nedopočítávají.
- Volitelné lokální vyhlazení izolovaných extrémních špiček mění výhradně zobrazení; detail uvádí původní i vykreslenou hodnotu. Barvy spojité plochy odpovídají výšce Z.
- Volitelné samostatné průměty X a Y, volba řádku/sloupce kliknutím na bod nebo výběrem, na mobilu samostatné čitelné křivky. Preference se ukládají osobně. Bez migrace.

## 1.2.13 – 2026-12-28

- Opraven skutečný kalendářní graf 3D v čase: měsíční rozlišení zobrazí X = dny 1–31 a Y = jednotlivé měsíce/roky; denní rozlišení X = hodiny 00:00–24:00 a Y = data. Roční rozlišení použije jednotlivé měsíce.
- Hodinové hodnoty se načítají ze skutečných nepřekrývajících se NR a EG.D měření po nejvýše sedmi dnech. Chybějící údaje zůstávají prázdné; denní VRM se nikdy nerozpočítává. Pokud veličina či režim obsahuje pouze denní data, graf to vysvětlí a zobrazí skutečné denní hodnoty. SPOT zachovává skutečné ceny a časově vážené průměry. Bez migrace.

## 1.2.12 – 2026-12-28

- Rozklad spotřeby domu a výroby FVE v koláčích nyní zahrnuje celý dostupný součet stejně jako karty; skutečně nerozlišená energie je samostatnou šedou částí, bez odhadování fyzických toků.
- 3D v čase má dvě kalendářní osy: čas dne × datum, den v měsíci × měsíc, měsíc × rok nebo rok × dekáda. Veličiny se přepínají; Z ukazuje naměřenou hodnotu. Zachovává mezery, opakovaný čas při změně UTC posunu a oddělené AC/DC.
- Historie obsahuje cenu SPOT v Kč/kWh z uložených cen NR/LINEA, včetně záporných a nulových cen. Krátká kalendářní období mají hodinové rozlišení, delší časově vážené průměry; chybějící ceny se neodhadují. Bez migrace.

## 1.2.11 – 2026-12-28

- Celkový souhrn, předvolba Vše, vlastní období a grafy respektují stejný zdrojový režim. Vše vychází ze skutečných krajních dat povolených zdrojů; totožné hranice používají stejnou odpověď.
- Koláče zobrazují součty energetických karet, včetně nul a označených dílčích měření. Podrobné směrové podíly VRM jsou samostatně označené; AC/DC se nesčítá.
- Místo matoucího podílu spotřeba/dodávka je kontrolní bilance FVE + nákup proti spotřebě + prodeji. Rozdíl není automaticky považován za ztrátu. Chybějící pokrytí je zřetelné. Bez databázové migrace.

## 1.2.10 – 2026-12-28

- Čtyři energetické karty v pořadí síť (nákup a prodej), baterie (nabití a vybití), FVE a dům. Výchozí barvy červená, modrá, zlatavě žlutá a zelená; vlastní dřívější barvy zůstávají.
- Jediný rozbalovací přehled kvality měření s oběma časovými rozsahy.
- Samostatný rotovatelný graf 3D v čase: stejné období, zdroje, součty a směry, skutečná prostorová projekce. Původní detail výkonu NR je nadále dostupný ve výhradním režimu NR. Bez migrace.

## 1.2.9 – 2026-12-28

- Energetické karty historie mají vlastní ikony FVE, domu, elektrické sítě a baterie, barevné podklady a osobní nastavení barev.
- Jednotky energie jsou ve výchozím stavu kWh; volitelně automatický převod na MWh, GWh nebo TWh, bez změny uložených dat, výpočtů nebo schématu.

## 1.2.8 – 2026-12-28

- Kalendářní a hodinové rozsahy jsou zkrácené ve formátu den.měsíc.rok, změny časového posunu zůstávají viditelné.
- Sbalený souhrn ukazuje pouze vybranou veličinu nebo skupinu; podrobnosti měření, využité zdroje, pokrytí i ostatní součty se zobrazí po rozbalení. Stav se ukládá samostatně pro období i celkový přehled.
- Přehledné souhrny na mobilu, bez změny uložených dat nebo databázového schématu.

## 1.2.7 – 2026-12-28

- Jedna dlouhodobá historie: sbalitelné součty od počátku měření, souhrn zvoleného období, graf a sbalitelná tabulka hodnot. Stav sekcí i typ grafu se ukládají do osobních nastavení.
- Společné směrové grafy sítě (odběr/dodávka) a baterie (nabití/vybití). Sloupce a křivky ve 2D/3D, koláčové podíly ze společných úplných záznamů, AC/DC odděleně.
- Celkové součty používají přednost EG.D → VRM → NR bez ohledu na filtr; vybrané období respektuje osobní prioritu. Žádné změny měřených hodnot ani schématu.

## 1.2.6 – 2026-12-28

- Výsuvné ouško menu na levém okraji pod záhlavím; opravené řádkování názvu GridSight.
- Kompaktní výběr období historie se šipkami, předvolbami, vlastními daty a nastavením zdroje, veličiny a rozlišení. Aktivní volby zůstávají viditelné i po zavření.
- Šipky posouvají sousední kalendářní období stejné délky nebo přesné hodinové okno po dokončených čtvrthodinách, bez změny zdrojových dat. Volby se ukládají do osobních nastavení Nextcloudu. Bez migrace databáze.

## 1.2.5 – 2026-12-27

- Výchozí energetický průběh 2D/3D zobrazuje šest hlavních veličin, každou s vlastním součtem a použitými zdroji, se stejnými hranicemi a rozlišením jako horní historie.
- Jediný API dotaz vrací všechny hlavní toky, výběr zdrojů probíhá samostatně pro každý den, interval a veličinu. Při výhradním EG.D se zobrazují pouze síťové toky.
- Podrobný výkon, SOC, teploty, predikce a SPOT z LINEA jsou dostupné pouze v režimu Pouze Node-RED; diagnostika ani starší odpověď nemohou přepsat souhrn jiného rozsahu. Denní VRM se nepřevádí na smyšlený průběh výkonu.
- Bez změn databázového schématu nebo měřených hodnot.

## 1.2.4 – 2026-12-27

- Automatické rozlišení podle skutečné délky období: 1/6/24 hodin po čtvrthodinách, až 93 dnů po dnech, delší historie po měsících, nad přibližně 10 let po letech.
- Rychlá předvolba období obnoví automatiku; ruční rozlišení zůstává dostupné a ukládá se pro aktuální období. Dříve uložená výchozí měsíční volba již nepřepíše automatiku.
- Horní i spodní graf 2D/3D a tabulka používají stejné rozlišení. Bez změny energetických dat či databázového schématu.

## 1.2.3 – 2026-12-27

- Přednost EG.D platí pouze pro odběr, dodávku a čistý odběr; ostatní veličiny a chybějící úplná měření doplní VRM, následně NR.
- Dřívější uložená volba EG.D se převede na režim přednosti. Výhradní EG.D je oddělená volba omezená na výměnu se sítí; nepodporované veličiny nejsou v nabídce aktivní.
- Stejný výběr pro oba energetické grafy a ochrana před použitím nesouvisejícího údaje EG.D. Bez migrace nebo změny měřených dat.

## 1.2.2 – 2026-12-27

- Sbalitelná dlouhodobá historie a osobní zapamatování stavu karty, režimu 2D/3D a vlastního období.
- Oba energetické grafy jsou odvozeny ze stejných období, agregací, veličin a priority zdrojů EG.D/VRM/NR; mezery nejsou nulové hodnoty.
- Samostatný původní 2D/3D detail LINEA respektuje stejné časové hranice, nepřekrývá rozlišení a neprodlužuje osu mimo výběr kvůli předpovědi.
- Zrušeno používání zastaralé odpovědi při změně výběru, opraveny kalendářní hranice 7/30 dnů a měsíců. Bez změny schématu či zápisů historie.
- Rozlišeny uložené a skutečně použité dny jednotlivých zdrojů, přesné jednotky a orientační doba pokrytí.

## 1.2.1 – 2026-12-27

- Opraven řádkový databázový zámek při importu a mazání historie VRM: parametrizovaný zápis kompatibilní s Nextcloud DBAL a MariaDB (včetně nulového počtu změněných řádků).
- Beze změny schématu a již uložených dat; rozšířen regresní test zámku a rollbacku.

## 1.2.0 – 2026-12-27

- Import denních energetických toků Victron VRM (HEHF 1.0.0) z počítače nebo Nextcloud Files s kontrolou před zápisem.
- Oříznutí prázdného začátku historie, zachování nul, chybějících hodnot a dnů, respektování místního času.
- Samostatná transakční evidence, deduplikace a uchování konfliktů; odstranění importu nemění data LINEA ani jiné importy.
- Dlouhodobá energetická historie: uložená priorita EG.D → VRM → Node-RED, alternativní pořadí, výhradní režimy, porovnání a rozdíl. Denní, měsíční a roční součty, skutečné čtvrthodiny EG.D/LINEA a nový rozsah Dva dny.
- Oddělení bateriových AC toků VRM od DC čítačů LINEA a zachování původních 2D/3D grafů a účtování.

## 1.1.1 – 2026-12-22

- Kompaktní widget nástěnky se sjednocenými rozměry, zalamováním a kontrastem tlačítka podle motivu.

## 1.1.0 – 2026-12-21

- Nový widget: síť, dům, baterie a FVE, denní bilance, SOC, teplota a prognóza výroby.

## 1.0.11 – 2026-12-18

- Vodorovná navigace nahrazena levým výsuvným menu na všech šířkách.
- O aplikaci je poslední položkou menu a má vlastní stránku nezávislou na nastavení.

## 1.0.10 – 2026-12-18

- Sekce „O aplikaci“ je nyní ve vlastní vizuálně oddělené kartě na stránce nastavení.
- Obsah nadále poskytuje HaCeSOFT Shared App Core; funguje nezávisle na načtení nastavení LINEA.
- Beze změny LINEA API, energetických dat, databázových migrací a sběrače.

## 1.0.9 – 2026-12-16

- Jednotná odolná komunikace s LINEA API pro živý přehled a historický sběrač: řízené timeouty, opakování pouze dočasných chyb a kontrola kontraktu.
- LIVE při výpadku jasně upozorní a podrží poslední zobrazované hodnoty; interval opakování se prodlužuje a po obnovení vrací.
- Sběrač odmítá staré nebo nedostupné vzorky; stavové logy se neopakují při každém pokusu.
- Stálé názvy runtime CSS/JS dle jednotného HaCeSOFT standardu 1.0.3.

## 1.0.8 – 2026-11-23
- Odstraněny duplicitní predikce výroby FVE a spotřeby domu z karty SPOT.
- Stávající odhad dne je nyní v kartě výroby doplněn ikonou ☀ a v kartě spotřeby ikonou 🏠.
- Beze změny zdrojů dat, výpočtů, historického sběru, LINEA API, migrací i databáze.


## 1.0.7 – 2026-11-23
- Zobrazení dlouhodobých součtů **nabito / vybito / bilance** od prvního uloženého měření GridSight místo čítačů Node-RED od restartu.
- Historické denní/hodinové/čtvrthodinové/pětiminutové agregáty se nesčítají dvakrát; datum začátku měření je viditelné.
- Zachováno API LINEA; trvalé součty jsou uchovávány v databázi, 12 překladů a nové regresní testy.

## 1.0.6 – 2026-11-22
- Dnešní prodej elektřiny ve SPOT panelu nově tvoří jediná přehledná informace: **hrubý výnos v Kč za dodanou energii v kWh**.
- Stav povolení prodeje a SPOT práh se nemění; hodnoty vycházejí ze stejného denního historického API jako v 1.0.5.
- Zachováno rozlišení chybějícího ocenění, světlý/tmavý motiv a 12 překladů. Bez změn DB, LINEA API i sběrače.

## 1.0.5 – 2026-11-22
- Ve SPOT kartě jsou nyní stav povolení prodeje a dnešní dodaná energie / hrubý výnos jasně odděleny.
- Z existujícího čtecího API historie se zobrazují zvlášť `exportKWh` a `saleCzk`; při chybějící ceně zůstává částka nedostupná, energie se zobrazuje.
- Přesnější popisky a vysvětlivky včetně rozlišení hrubého odhadu od skutečného vyúčtování; úprava světlého i tmavého motivu.
- Žádné změny schématu databáze, sběru, cenových algoritmů ani API LINEA.

## 1.0.4 – 2026-11-22
- Přímé zobrazení oficiálního minima a maxima SPOT pro dnešek i zítřek, jsou-li k dispozici v LINEA API.
- Samostatná databázová tabulka pro dvě oficiální denní ceny; bez výpočtu z hodinových dat.
- Doplňková migrace zachovává předchozí historii, všech 12 jazyků a komentované zdroje.
- Vyžaduje zveřejnění polí `minPrice/maxPrice` v LINEA API pro zobrazení hodnot.


## 1.0.3 — 2026-11-22

- Veřejný popis v Nextcloud App Storu nově odkazuje na samostatný projekt [LINEA](https://github.com/hacesoft/Linea) jako zdroj živých dat.
- Česká i anglická dokumentace nyní vysvětlují vztah mezi LINEA, jeho API pouze pro čtení a aplikací GridSight.
- Zachovány dosavadní funkce, popis API i jednotlivých datových polí; aktualizovány verzované prostředky pro obnovení cache.

## 1.0.2 — 2026-11-22

- Sjednocena struktura českého a anglického README s dokumentačním stylem Hacesoft FamilyTree.
- Zobrazen existující snímek GridSight přímo z GitHubu v README a přehledových návodech.
- Stejný snímek se používá pro App Store včetně malého náhledu.
- Aktualizována verze CSS/JS kvůli spolehlivému obnovení cache; chování monitoringu a API zůstává beze změny.

## 1.0.1 — 2026-11-21

- Upřesněna maďarská notace interních proměnných a doplněny české komentáře vstupů/výstupů funkcí a callbacků.

- Dočasná nedostupnost Node-RED / LINEA API se hlásí jako informační oznámení bez technických podrobností; automatický pokus o opětovné spojení a odstranění oznámení po obnovení služby.
- Odlišení dočasného transportního výpadku od nekompatibilního API a skutečných chyb.
- Sjednoceny podklady, texty, formuláře a grafy s aktuálním světlým či tmavým motivem Nextcloudu.
- Verzované CSS/JS 1.0.1 kvůli obnovení assetů po upgradu.
- Rozšířen vícejazyčný popis funkcí, aktualizovány české a anglické návody a lokalizace rozhraní.
- Instalační dokumentace odpovídá 18krokovému instalátoru; rozhraní je přeloženo také do maďarštiny.


## 1.0.0 — 2026-10-20

První veřejné vydání GridSight pro Nextcloud 35.

### Funkce
- Živé energetické toky a přehled výroby a spotřeby
- Historie měření a 2D/3D grafy
- Spotové ceny a analýzy vyúčtování elektřiny

### Kompatibilita
- Nextcloud 35 a PHP 8.3+.
- Vyžaduje Hacesoft Shared App Core 0.18.8 nebo novější.
