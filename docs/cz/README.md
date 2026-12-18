[🇨🇿 **Česky**](README.md) | [🇬🇧 English](../en/README.md)

# GridSight – dokumentace

## Odkud pocházejí data

Živá měření zpřístupňuje [projekt LINEA pro Node-RED](https://github.com/hacesoft/Linea) přes své API pouze pro čtení (schéma 1). LINEA může samostatně zajišťovat řízení FVE/ESS, ale GridSight tyto řídicí funkce nevyvolává; slouží k přehledu, historii a vyhodnocení. Podrobnosti o trasách a datových polích najdete v [referenci API](08_API_A_DATOVA_POLE.md).

GridSight zobrazuje energetické a technické údaje poskytované LINEA API uvnitř Nextcloudu. Živý přehled je jen pro čtení; vlastní databáze slouží k historii, událostem, importovaným datům EG.D a výpočtům. Rozhraní a společné služby poskytuje Shared App Core.

## Snímek obrazovky

![Energetický přehled GridSight LIVE](https://raw.githubusercontent.com/hacesoft/GridSight/main/screenshot/01.png)

1. [Instalace a provoz](01_INSTALACE.md)
2. [Ovládání](02_OVLADANI.md)
3. [Data a historie](03_DATA_A_HISTORIE.md)
4. [Denní SPOT výpočet](04_SPOT.md)
5. [Analýza elektřiny a import EG.D](05_ANALYZA_ELEKTRINY.md)
6. [Kompletní přehled funkcí a oznámení](06_PREHLED_FUNKCI_A_OZNAMENI.md)
7. [API a datové položky](08_API_A_DATOVA_POLE.md)

## Jazykové mutace

Rozhraní aplikace podporuje všech 11 jazyků: čeština (`cs`), angličtina (`en`), němčina (`de`), španělština (`es`), francouzština (`fr`), italština (`it`), nizozemština (`nl`), polština (`pl`), portugalština (`pt`), slovenština (`sk`) a ukrajinština (`uk`). Nepodporovaný jazyk i jednotlivý chybějící překlad používají angličtinu (EN). Katalogy obsahují shodnou úplnou sadu klíčů a zachovávají proměnné ve zprávách. Texty pocházející přímo ze serveru či komponent Core se řídí lokalizací těchto služeb. Uživatelská a technická dokumentace jsou česky a anglicky. Doplňková maďarština (`hu`) má rovněž úplný katalog všech 594 překladových klíčů, včetně delších popisů a oznámení o výpadku LINEA API. Technické identifikátory a názvy produktů se nepřekládají.

