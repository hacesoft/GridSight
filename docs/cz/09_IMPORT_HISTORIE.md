# Import a správa energetické historie (GridSight 1.2.17)

## Import VRM

1. Přihlaste se jako správce Nextcloudu a otevřete GridSight → Nastavení → Import a správa historie.
2. Vyberte JSON formátu HEHF 1.0.0 z počítače nebo soubor ze svého úložiště Nextcloudu. Pokud není systémový výběr souboru k dispozici, zadejte cestu relativní ke svým Souborům (např. `/Historie/export.json`). Cílem je aktuální jediná instalace GridSight.
3. Zvolte **Zkontrolovat a zobrazit náhled**. Zkontrolujte ID VRM, skutečné období, nové záznamy, překryvy, shodné a konfliktní dny, chybějící hodnoty a vzorek. Neplatný soubor je odmítnut celý. Limit je 10 MiB a 20 000 dnů; platí také limity uploadu Nextcloudu.
4. Potvrďte **Importovat historii**. Server opět ověří dokument a jeho SHA-256 z náhledu; změněný dokument se nezapíše. Indikátor ukazuje probíhající kontrolu či zápis, nikoli odhadnutá procenta.
5. Evidence importů umožňuje konkrétní import odstranit. Shodné existující verze sdílené s dalšími importy zůstávají. Konfliktní hodnoty se ukládají jako samostatné verze; automatická volba VRM je u daného konfliktního dne vyloučena, dokud není konflikt vyřešen odstraněním příslušného importu. V denním detailu jsou dostupné původní konfliktní hodnoty.

Import nepotřebuje token VRM ani MQTT. Tabulky LINEA a EG.D, účetní výpočty a trvalé bateriové DC čítače se nemění. První import určí VRM site a zónu; jiné site/zóny se nepřimíchají. Před importem jiné instalace je třeba odstranit všechny importy původní instalace. Nejde o podporu více živých instalací.

## Historie a priorita zdrojů

Přepínač **Priorita zdrojů** je v rozbalovacím panelu časového období. Aktivní priorita je vidět přímo v Historii. Volby:

- Přednost EG.D → VRM → NR (výchozí; ostatní veličiny a chybějící měření doplní VRM či NR)
- VRM → EG.D → NR
- NR → EG.D → VRM
- Výhradní zdroje: Pouze EG.D (odběr/dodávka) / Pouze VRM / Pouze Node-RED
- Porovnání NR / VRM a Rozdíl NR − VRM

Výběr, veličina, rozlišení a přednastavený časový rozsah se ukládají pro aktuálního uživatele Nextcloudu. Režimy s prioritou vyberou pro každý den a veličinu jedinou nejlepší dostupnou úplnou hodnotu; pokud žádná úplná není, lze zobrazit skutečné neúplné měření NR s viditelným označením. Výhradní režimy nepoužívají náhradní zdroj. U výhradního EG.D lze zobrazit jen odběr, dodávku nebo čistý odběr; je-li dříve vybrána jiná veličina, přepne se na odběr. Staré uložené nastavení EG.D se od verze 1.2.3 načte jako přednost EG.D → VRM → NR. Nula je platná hodnota, null není nula.

EG.D obsahuje pouze změřený odběr a dodávku (a z nich vypočtený čistý odběr). Ve výchozí prioritě tedy nikdy nenahradí výrobu FVE; VRM/NR se volí samostatně pro každou takovou veličinu. Výroba FVE, spotřeba domu a bateriové toky z něj nejsou odvozovány. VRM denní toky vycházejí z lokálního dne a poskytují mimo jiné výrobu, spotřebu, nabíjení a vybíjení, pokud jsou všechny potřebné toky dostupné. Údaj kwh je kontrolní součet, ne spotřeba. Podíl baterie na spotřebě není totéž co podíl energie původem z FVE.

Podrobnost 1 h, 6 h a 24 h využívá pouze skutečné dokončené čtvrthodiny EG.D a LINEA; VRM má jen denní součty a v této podrobnosti se nepoužívá. Dva dny znamenají včera a dnes v místním čase. Pro delší období jsou k dispozici denní, měsíční a roční součty a vlastní data od/do. Volba Vše vychází ze skutečné dostupnosti dat; úvodní prázdné období exportu VRM se neoživuje. Souhrny uvádějí počet známých dnů a rozložení zdrojů. Pokud chybí hodnoty uvnitř zvoleného období, součet známých hodnot není vydáván za úplný součet období.

LINEA dávky se sčítají v jediném nejlépe pokrytém nepřekrývajícím se rozlišení. Úplnost znamená alespoň 99,5 % délky místního dne/čtvrthodiny; historická LINEA nemá zvláštní pokrytí všech jednotlivých senzorů. Denní UTC agregát, který zasahuje do dvou lokálních dnů, se nepřipisuje jednomu dni. EG.D vyžaduje souvislé pokrytí čtvrthodinami. Porovnání NR a VRM používá pouze společné úplné dny obou zdrojů a významově odpovídající veličiny. Při nulové hodnotě VRM je relativní odchylka nedostupná.

Bateriové AC toky VRM a DC měření LINEA se při porovnání nepovažují za stejnou veličinu. Pokud se v agregovaném období použijí oba zdroje, součty se zobrazí odděleně. Původní graf výkonu 2D/3D zůstává samostatně rozbalitelný v Historii a vždy obsahuje skutečná měření Node-RED. Není z něj vytvářena umělá interpolace historických VRM hodnot.

## Databáze

Nativní aditivní migrace Nextcloudu 009003 vytváří tabulky `hc_gridsight_vrm_import`, `hc_gridsight_vrm_day`, `hc_gridsight_vrm_link`, `hc_gridsight_vrm_lock`. Import je jedna transakce se serializací souběžných zápisů. Originální toky jsou zachovány jako JSON čísla (dvojitá přesnost bez zaokrouhlení na kWh pro prezentaci) včetně null a původní časové značky v ms. Žádné energetické hodnoty z pomocných bloků se znovu nesčítají.

Součástí zdrojového projektu jsou izolované regresní testy parseru, transakční evidence, překryvů, odstranění a součtů. Produkční nasazení a migraci je nutné ověřit na testovací kopii Nextcloudu před aktualizací živé instalace.

## Společný výběr historie od 1.2.2

Horní přehled lze sbalit. Horní a spodní energetický graf 2D/3D používají totožná data, období, rozlišení a zdrojovou prioritu; 3D sloupce ukazují stejné hodnoty jako 2D. Výběr veličiny lze změnit také ve spodním grafu. Přehled uložených a použitých dnů je oddělený: uložené záznamy zdrojů se mohou překrývat, použité záznamy vycházejí z vybrané veličiny a priority. EG.D má měření odběru a dodávky, nikoliv výroby FVE. Přepočet nesouvislého počtu dnů na roky, měsíce a dny je orientační (365/30), přesný počet dnů zůstává uvedený. Krátká časová období udávají počet skutečných čtvrthodin. Chybějící údaje nejsou nulové. Stav sbalení, 2D/3D režim a vlastní data od/do se ukládají do osobních nastavení. Detail LINEA používá stejný rozsah, ale zůstává zdrojem měřeného výkonu a ostatní telemetrie.

## Automatické rozlišení od 1.2.4

Rychlá předvolba vždy nastaví automatické rozlišení. Rozsah 1/6/24 hodin zůstává po skutečných dokončených čtvrthodinách; denní rozsahy do 93 dnů včetně (tedy i 30 dnů a 3 měsíce) mají jeden sloupec a řádek za každý kalendářní den, včetně mezer v měření. Od 94 do 3660 dnů jsou výchozí měsíce, nad tuto hranici roky. Automatika platí i při vlastním rozsahu od/do. U denních dat lze ručně vybrat dny, měsíce nebo roky; po návratu do aplikace se obnoví ruční preference aktuálního období. Výběr další rychlé předvolby ji vrátí na automatiku. Starší implicitní měsíční rozlišení se nepřebírá do nové preference. Souhrny, zdroje, časové hranice a hodnoty obou grafů jsou shodné.

## Jednotná priorita všech energetických grafů od 1.2.5

Energetický průběh 2D/3D má výchozí volbu Vše (výroba FVE, spotřeba domu, odběr, dodávka, nabíjení a vybíjení). Každý průběh má vlastní energetické měřítko kWh, stejný rozsah a rozlišení jako horní tabulka, samostatný součet, počty pokrytí a barvy skutečně použitých zdrojů. Je možné vybrat i jedinou veličinu. Smíšené AC/DC součty baterie zůstávají oddělené. Výhradní EG.D ukazuje jen odběr a dodávku (v jednotlivém výběru také čistý odběr); porovnání zobrazuje jen srovnatelné veličiny. API používá volitelný parametr `flows=1` a vrací šest toků v jedné odpovědi. Starý kontrakt bez tohoto parametru zůstává stejný.

Podrobný původní graf výkonu LINEA, SOC, teplot, SPOT a predikcí se zpřístupňuje pouze při volbě Pouze Node-RED. V ostatních režimech se používají skutečná energetická měření vybraných zdrojů, nikoliv zdánlivý výkon nebo teplota dopočítaná z VRM. Krátká časová období zachovávají existující skutečné čtvrthodiny a chybějící denní VRM se uměle nerozdělují.

## Kompaktní ovládání od 1.2.6

Levým ouškem pod logem otevřete nebo zavřete navigaci. V Historii otevřete středové tlačítko období a vyberte předvolbu nebo vlastní data od/do a potvrďte Zobrazit. Ve stejném panelu zvolíte prioritu zdrojů, rozlišení a veličinu; jejich výběr se projeví ihned. Po zavření zůstávají aktivní volby a přesný rozsah viditelné pod záhlavím. Šipky posouvají stejně dlouhá sousední kalendářní období (u dneška se rozsah omezí na aktuální den) nebo přesná hodinová okna; u volby Vše jsou neaktivní. Časový posun hodinového okna se ukládá do osobního nastavení. Pro návrat k pohyblivému aktuálnímu rozsahu vyberte znovu předvolbu. Žádné měření se nemění.

## Jednotná dlouhodobá historie od 1.2.7

- Souhrn od začátku měření používá celé dostupné období. Od 1.2.11 oba souhrny respektují stejný vybraný zdrojový režim; časový filtr omezuje jen souhrn vybraného období.
- Výběr Síť obsahuje nákup a prodej, Baterie nabíjení a vybíjení. Kladné hodnoty označují odběr/nabíjení, záporné dodávku/vybíjení. AC hodnoty VRM a DC hodnoty NR se nesčítají.
- Sloupce a křivky mají shodné energetické hodnoty a časové skupiny; 3D je vizuální prostorový efekt. Křivky nepředstavují okamžitý výkon a nepřekrývají chybějící údaje.
- Od 1.2.11 hlavní koláče zobrazují stejné dostupné součty jako karty; skutečné pokrytí je uvedeno u každého toku. Spotřeba a prodej jsou výstupy v samostatné kontrole bilance, nikoli podílový koláč. Rozdělení spotřeby domu a produkce FV je dostupné z původních odpovídajících toků VRM. Baterie je rozdělena podle AC/DC. Nulový součet nemá definované procentní podíly. Srovnávací rozdíly nejsou koláčové podíly.
- Souhrn celého monitorování a tabulku hodnot lze nezávisle sbalit; jejich stav a typ grafu se ukládají do osobních předvoleb. Podrobná telemetrie zůstává dostupná při výhradním režimu NR ve stejné kartě.

## Zkrácené datum a podrobnosti měření od 1.2.8

- Zobrazení kalendářního rozsahu používá den.měsíc.rok, například 10–15.12.2026 nebo 28.11. – 15.12.2026. U časového rozsahu se ponechávají oba časy; pokud se během něj změní posun UTC (letní/zimní čas), zobrazí se oba posuny. Interní ISO datum, časové hranice a API se nemění.
- Sbalený souhrn období ukazuje vybranou energetickou veličinu (oba směry sítě/baterie nebo všechny hlavní toky při volbě Všechny energetické toky). Po rozbalení Podrobností měření jsou dostupné ostatní součty, pokrytí, dostupné a použité zdroje, chybějící údaje a konflikty.
- Podrobnosti celého monitorování a zvoleného období lze otevřít nezávisle; stav se ukládá do osobních nastavení Nextcloudu. Tabulka jednotlivých období má nadále vlastní sbalení.

## Vzhled historie od 1.2.9

V Nastavení → Vzhled historie lze zapnout nebo vypnout barevné pozadí karet, individuálně změnit barvu FVE, domu, sítě a baterie a obnovit výchozí barvy. Volba jednotek **Vždy kWh** je výchozí. **Automaticky** převádí hodnoty podle velikosti na MWh, GWh nebo TWh (např. 25 887,42 kWh → 25,88742 MWh). Graf vždy používá jednu jednotku na osu, tabulky, souhrny a detaily se formátují samostatně. Předvolby se ukládají do osobního nastavení Nextcloudu. Nemění se zdrojové hodnoty ani výpočty.

## Čtyři energetické karty a 3D v čase od 1.2.10

Oba souhrny mají vždy stejné pořadí: síť (nákup/prodej), baterie (nabití/vybití), FVE a dům. Nedostupné hodnoty jsou pomlčka, AC/DC oddělené. Rozbalovací panel kvality porovnává pokrytí celoživotního a vybraného období v jediné tabulce. Nová výchozí paleta: červená, modrá, žlutá a zelená. Staré výchozí barvy se obnoví automaticky; odlišné vlastní barvy zůstávají.

Typ grafu **3D v čase** používá prostorovou projekci skutečné kalendářní mřížky s jemnějšími buňkami ve stejném vybraném období (viz níže). Tažením se otáčí, tlačítky nebo kolečkem mění měřítko. Původní plochu výkonu, SOC a teplot je možné rozbalit v režimu Pouze Node-RED.


## Sjednocené období, součty a energetická bilance od 1.2.11

Předvolba Vše zobrazuje první a poslední skutečný den povoleného zdroje nebo kombinace zdrojů. Vlastní datum se synchronizuje podle serveru. Stejná kalendářní data a zdroj vracejí stejné hodnoty bez ohledu na způsob výběru. U krátkého hodinového rozsahu jsou viditelné přesné časy; pokud data nezměníte, potvrzení zachová totožné hodinové okno. Změněné datum znamená celé dny.

Celkový a vybraný souhrn respektují stejnou prioritu. Hlavní koláče zobrazují stejné dostupné součty jako karty a u každé veličiny počet pokrytých dnů nebo intervalů. Při neúplném pokrytí nejde o úplnou bilanci. Podrobný skutečný tok z/do domu a FVE je dostupný jen z odpovídajících záznamů VRM. Baterie AC a DC jsou nadále oddělené.

Vstupy = výroba FVE + odběr ze sítě; výstupy = spotřeba domu + dodávka do sítě. Rozdíl může být způsoben stavem baterie, ztrátami, rozdílným měřicím místem nebo chybějícími hodnotami. Není samostatně naměřenou ztrátou ani dopočteným bateriovým tokem.


## Shodné celkové podíly, kalendářní 3D a historický SPOT od 1.2.12

- Rozklad spotřeby domu a využití FVE má stejný součet jako energetická karta. Šedá část Bez změřeného rozkladu představuje známou energii, jejíž fyzický tok není dostupný (např. NR místo VRM). Skutečné podíly VRM se nepřepočítávají na neznámou energii.
- Od 1.2.13 má graf 3D v čase při rozlišení Měsíce X = jednotlivé dny 1–31, Y = měsíc a rok; při rozlišení Dny X = hodiny 00:00–24:00, Y = datum; při rozlišení Roky X = jednotlivé měsíce, Y = rok. Z je zvolená veličina. Krátká časová období zachovávají naměřené čtvrthodiny. Hodinová stránka používá skutečné nepřekrývající se měření NR a EG.D (API range=hours, nejvýše sedm místních dnů). VRM poskytuje denní součty, které nikdy nedělíme na hodiny; pro výhradní denní režimy či veličiny se s vysvětlením zobrazí denní mřížka. Součty karet a tabulky zůstávají ve zvoleném rozlišení. Chybějící hodnoty se nevyplňují a opakovaný místní čas při změně posunu má dva body. Jednotlivé směry a AC/DC se přepínají mimo mřížku.
- V nabídce Energetická veličina je Cena SPOT (CZK/kWh) z databáze NR/LINEA. Přednost mají uložené hodinové ceny, starší nepřekrývající se cenové bloky doplní chybějící údaje. V automatickém kalendářním období do 7 dnů jsou hodinové ceny, delší rozlišení respektuje volbu dnů, měsíců či roků. Čtvrthodinový pohled používá existující hodinovou cenu; nejde o čtyři nezávislá cenová měření. Průměr se váží skutečně pokrytými sekundami, zachovává znaménko i nulu a chybějící cena zůstává mezerou. Cena není energie ani podíl; používají se sloupce, křivky a 3D v čase, nikoli koláč. Výhradní VRM/EG.D neměří SPOT. API s metric=spot připojuje strukturu spot (periods/hours, pokryté a očekávané sekundy), energetické toky jsou nezměněny.


## Spojitá plocha, vyhlazení a řezy 3D od 1.2.14

- V režimu 3D v čase lze přepínat Sloupce a Spojitá plocha. Plocha spojuje čtyři skutečně přítomné sousední vrcholy, řidší sousední body se zobrazují jako úseky. Chybějící a opakované hodiny nevytvářejí umělou výplň. Barvy vyjadřují výšku Z, původ zdroje zůstává v detailu bodu.
- Vyhladit extrémní špičky je výchozím stavem vypnuto. Lokální robustní medián okolních úplných měření stejného zdroje nahradí pouze izolované odlehlé hodnoty ve vykreslené geometrii. Součty, tabulka, databáze a ostatní typy grafů se nemění. Počet upravených bodů je uveden a detail zobrazuje původní i zobrazenou hodnotu.
- Řez X promítá zvolený řádek (pevné Y), řez Y zvolený sloupec (pevné X). Bod nebo výběrová nabídka mění řezy, obě projekce mají shodnou stupnici Z. Na úzké obrazovce se křivky zobrazí samostatně pod grafem. Typ plochy, vyhlazení a viditelnost řezů jsou osobní preference.

## Celé období, samostatné okno a řezy 1.2.15

3D graf zobrazuje celý vybraný rozsah. Hodiny se načtou v menších dávkách bez doplňování VRM. Posuvníky řezů X/Y určují konkrétní kalendářní řadu. Na barevné stupnici je nula zelená, záporné hodnoty modré a kladné žluté až červené. Najetím na stupnici se zobrazí dočasný vodorovný řez Z; zaškrtnutím nebo kliknutím se aktivuje trvalý řez. Otevření v novém okně zobrazí nezávislou kopii aktuálního pohledu. PNG a SVG obsahují graf, období, legendu a aktivní řezy. Schránka vyžaduje podporu a povolení prohlížeče. Plynulé automatické obnovení ponechá platná data a aktuální pohled i při chybě.
