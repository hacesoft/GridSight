<?php

/**
 * Hacesoft GridSight – výjimka pro dostupné API se zastaralým měřením.
 * Historie: 2026-12-16 – oddělení stáří dat od výpadku transportu.
 * Maďarská notace: v tomto souboru nejsou proměnné.
 */

declare(strict_types=1);

namespace OCA\HcGridSight\Service;

use RuntimeException;

/** Odlišuje starý snímek LINEA od chyb HTTP a nekompatibilního API. */
class LineaApiStaleException extends RuntimeException {}
