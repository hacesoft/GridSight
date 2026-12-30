<?php

declare(strict_types=1);

// Historie: 2026-12-30 – verze 1.2.17: úplné jazykové changelogy CP21.
// Historie: 2026-12-30 – verze 1.2.16: oprava výstupu full-source pro Publisher.
// Historie: 2026-12-27 – verze 1.2.3: přednost EG.D po jednotlivých veličinách.
// Historie: 2026-12-27 – verze 1.2.4: automatické rozlišení časových období.
// Historie: 2026-12-28 – verze 1.2.7: sjednocená historie, součty a typy grafů.
// Historie: 2026-12-28 – verze 1.2.6: kompaktní volba historie a ouško navigace.
// Historie: 2026-12-27 – verze 1.2.5: jednotný výběr zdroje pro šest energetických průběhů.
// Historie: 2026-12-27 – verze 1.2.2: společný model grafů historie.
// Historie: 2026-12-27 – verze 1.2.0 s HEHF a prioritou zdrojů historie; 1.2.1 oprava importu.
namespace OCA\HcGridSight\AppInfo;

use OCA\HcGridSight\Dashboard\GridSightWidget;
use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IRegistrationContext;

class Application extends App implements IBootstrap {
    public const APP_ID = 'hc_gridsight';
    public const VERSION = '1.2.17';
    public const EVENT_PREFIX = self::APP_ID . ':';

    /**
     * Inicializuje instanci a převezme požadované závislosti.
     *
     * Vstupy: žádné vstupní parametry.
     * Výstup: `void` – nastaví závislosti nebo počáteční stav instance; konstruktor žádnou hodnotu nevrací.
     * @return void nastaví závislosti nebo počáteční stav instance; konstruktor žádnou hodnotu nevrací
     */
    public function __construct() {
        parent::__construct(self::APP_ID);
    }

    /**
     * Registruje služby a integrační body aplikace při spuštění Nextcloudu.
     *
     * Vstupy: `$context` (IRegistrationContext) – registrační kontext Nextcloudu.
     * Výstup: `void` – registruje služby aplikace, bez návratové hodnoty.
     *
     * @param IRegistrationContext $context registrační kontext Nextcloudu
     * @return void registruje služby aplikace, bez návratové hodnoty
     */
    public function register(IRegistrationContext $context): void {
        $context->registerDashboardWidget(GridSightWidget::class);
    }

    /**
     * Dokončí inicializaci aplikace a případné napojení služeb.
     *
     * Vstupy: `$context` (IBootContext) – registrační kontext Nextcloudu.
     * Výstup: `void` – dokončí start aplikace; nevrací hodnotu.
     *
     * @param IBootContext $context registrační kontext Nextcloudu
     * @return void dokončí start aplikace; nevrací hodnotu
     */
    public function boot(IBootContext $context): void {
    }
}
