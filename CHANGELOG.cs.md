# Přehled změn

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
