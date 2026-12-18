[🇨🇿 **Česky**](04_SPOT.md) | [🇬🇧 English](../en/04_SPOT.md)

# Denní dodávka a SPOT

Kladný výkon `energy.grid.powerW` znamená odběr ze sítě, záporný dodávku. Sběrač z výkonu a délky platného vzorku vypočítává energii. U dodávky násobí energii cenou `spot.currentPrice` platnou v okamžiku vzorku. Takto získané částky sčítá; neoceňuje celodenní dodávku poslední známou cenou. Zápornou SPOT cenu zachová.

Energie a peněžní součet se zapisují po dokončení pětiminutového bloku. Cena pro graf se uchovává samostatně po hodinách UTC v `hc_gridsight_spot_hour`. Denní účet v `hc_gridsight_daily` používá místní kalendářní den `Europe/Prague`, začíná každý den od nuly a vzniká součtem uložených bloků, takže opakovaný zápis nezapočítá data dvakrát. Hodnota v kartě SPOT je hrubá hodnota naměřené dodávky; nejde o konečnou fakturovanou částku.

Při chybějící ceně se dodaná energie eviduje, ale neoceňuje nulovou cenou. Úplná denní částka se pak zobrazuje jako „—“. Uložena je také celková odebraná energie. Živý endpoint dál vrací `purchaseCzk: null`; samostatná [měsíční analýza odběru](05_ANALYZA_ELEKTRINY.md) používá report EG.D a zadané ceny a časy HDO. Nepřevádí neověřený stav Shelly „noční proud“ na tarif.

Graf hodinového SPOTu vykresluje nastavený `ess.settings.spotThresholdPrice` jako pojmenovanou vodorovnou čáru. Ceny na prahu nebo nad ním jsou zelené, pod prahem červené; nulová osa zůstává odlišena. Sousední hodinové úseky spojuje svislý přechod; při překročení prahu se jeho barva změní přesně na čáře prahu. Pokud v datech chybí sousední hodina, spojnice přes mezeru nevznikne.

Od verze 1.0.6 karta LIVE odděluje **povolení prodeje do sítě** od jediného panelu **Dnešní prodej (SPOT)**. V jednom řádku je uveden **hrubý výnos podle SPOT v Kč za dnes dodanou energii v kWh** (např. „8,66 Kč za 1,66 kWh“). Pro obě hodnoty se používá existující denní historie; nic se neodvozuje z aktuální ceny. Pokud část dnešní dodávky nemá uloženou SPOT cenu, energie zůstane čitelná, ale celkový výnos je `—`. Jde o hrubé orientační ocenění, nikoli konečné vyúčtování Delta Green.

Čtecí endpoint `/apps/hc_gridsight/api/history/daily` vrací den, časové pásmo, odebranou a dodanou energii v kWh, úplnou tržbu `saleCzk` nebo `null`, oceněnou část `pricedSaleCzk`, neoceněnou dodávku a informaci o pokrytí měření.

## Oficiální denní minimum a maximum (od verze 1.0.4)

Widget LIVE zobrazuje čtyři údaje: minimum a maximum dneška a zítřka.
V databázi `hc_gridsight_spot_day` se ukládají **dva údaje na den**,
`min_price_x1000000` a `max_price_x1000000` v pevném měřítku 10⁻⁶ CZK/kWh.
Klíčem je datum `YYYY-MM-DD` v zóně `Europe/Prague`; `recorded_at` obsahuje čas posledního zápisu.
Zítřejší řádek lze uložit ještě dnes, jakmile jsou údaje zveřejněny.

**Přímý kontrakt LINEA API** (číselné hodnoty, žádné odvozování):

```json
{
  "spot": {
    "available": true,
    "today": {"available": true, "date": "2026-11-22", "minPrice": 4.62, "maxPrice": 5.89},
    "tomorrow": {"available": true, "date": "2026-11-23", "minPrice": 4.45, "maxPrice": 7.80}
  }
}
```

Hodnoty v příkladu jsou **pouze ilustrační**. Pole `minPrice` a `maxPrice` musí
LINEA dodat z již zveřejněných oficiálních tržních údajů používaných v Node-RED.
LINEA flow musí tato samostatná pole zveřejňovat ve stavovém API; starší flow bez těchto polí je nemusí poskytovat. Pokud chybějí, GridSight zobrazí pomlčku a do této tabulky nic nevloží.
Neprohledává `prices[]`, nevypočítává min/max, průměr ani nepoužívá aktuální cenu jako náhradu.
Běžné hodinové SPOT ceny zůstávají v `hc_gridsight_spot_hour` beze změny.
