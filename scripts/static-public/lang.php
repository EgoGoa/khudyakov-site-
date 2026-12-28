<?php
// Язык главной по стране посетителя. Сюда .htaccess отдаёт только «/» и
// «/content/», и только людей, которые зашли извне и не выбирали русский сами.
//   браузер на русском (русский первым в Accept-Language) → русская главная;
//   СНГ или страна неизвестна → русская главная, как раньше;
//   остальные страны          → 302 на /en/content/;
//   выбран EN в шапке         → английская из любой страны.
// Страну берём из базы DB-IP, которую reg.ru сам ставит и обновляет на
// сервере: IP наружу не уходит и не сохраняется. Нет базы — русская версия.

const GEO_DB = '/usr/share/regru-geoip2-database/dbip-city-lite.mmdb';
const RU_COUNTRIES = ['RU', 'BY', 'KZ', 'KG', 'TJ', 'UZ', 'TM', 'AM', 'AZ', 'MD'];

/** Значение из секции данных MMDB: [значение, позиция после него]. */
function mmdb_value($f, int $base, int $pos, int $depth = 0): array
{
    if ($depth > 16) throw new RuntimeException('mmdb depth');
    $read = function (int $at, int $n) use ($f): string {
        if ($n === 0) return '';
        fseek($f, $at);
        $s = fread($f, $n);
        if ($s === false || strlen($s) !== $n) throw new RuntimeException('mmdb read');
        return $s;
    };
    $int = fn(string $s): int => (int)hexdec(bin2hex($s));
    $ctrl = ord($read($base + $pos++, 1));
    $type = $ctrl >> 5;
    if ($type === 1) { // ссылка на другое место
        $n = (($ctrl >> 3) & 3) + 1;
        $v = $int($read($base + $pos, $n));
        if ($n < 4) $v += (($ctrl & 7) << (8 * $n)) + [1 => 0, 2 => 2048, 3 => 526336][$n];
        return [mmdb_value($f, $base, $v, $depth + 1)[0], $pos + $n];
    }
    if ($type === 0) $type = 7 + ord($read($base + $pos++, 1));
    $size = $ctrl & 31;
    if ($size > 28) {
        $n = $size - 28;
        $size = $int($read($base + $pos, $n)) + [1 => 29, 2 => 285, 3 => 65821][$n];
        $pos += $n;
    }
    if ($type === 7) { // словарь
        $map = [];
        while ($size-- > 0) {
            [$k, $pos] = mmdb_value($f, $base, $pos, $depth + 1);
            [$map[$k], $pos] = mmdb_value($f, $base, $pos, $depth + 1);
        }
        return [$map, $pos];
    }
    if ($type === 11) { // список
        $list = [];
        while ($size-- > 0) [$list[], $pos] = mmdb_value($f, $base, $pos, $depth + 1);
        return [$list, $pos];
    }
    if ($type === 14) return [$size !== 0, $pos]; // да/нет: значение в размере
    $raw = $read($base + $pos, $size);
    return [in_array($type, [5, 6, 9], true) ? $int($raw) : $raw, $pos + $size];
}

/** Код страны («VN») или null, если определить не удалось. */
function country_of(string $ip, string $db): ?string
{
    $bin = @inet_pton($ip);
    $f = $bin === false ? false : @fopen($db, 'rb');
    if (!$f) return null;
    try {
        stream_set_read_buffer($f, 0);
        $size = fstat($f)['size'];
        $tail = min($size, 65536);
        fseek($f, $size - $tail);
        $mark = "\xAB\xCD\xEFMaxMind.com";
        $chunk = stream_get_contents($f);
        $at = strrpos($chunk, $mark);
        if ($at === false) return null;
        $meta = mmdb_value($f, $size - $tail + $at + strlen($mark), 0)[0];
        $nodes = $meta['node_count'];
        $bits = $meta['record_size'];
        if ($bits !== 24 && $bits !== 32) return null;
        $w = $bits >> 3;
        if ($meta['ip_version'] === 6 && strlen($bin) === 4) $bin = str_repeat("\0", 12) . $bin;
        if ($meta['ip_version'] === 4 && strlen($bin) === 16) return null;
        $node = 0;
        for ($i = 0, $n = strlen($bin) * 8; $i < $n && $node < $nodes; $i++) {
            $bit = (ord($bin[$i >> 3]) >> (7 - ($i & 7))) & 1;
            fseek($f, $node * 2 * $w + $bit * $w);
            $node = (int)hexdec(bin2hex((string)fread($f, $w)));
        }
        if ($node <= $nodes) return null;
        $row = mmdb_value($f, $nodes * 2 * $w + 16, $node - $nodes - 16)[0];
        $c = $row['country'] ?? null;
        if (is_array($c)) $c = $c['iso_code'] ?? null; // так страна лежит в обычных базах
        return is_string($c) && preg_match('/^[A-Z]{2}$/', $c) && $c !== 'ZZ' ? $c : null;
    } catch (Throwable $e) {
        return null;
    } finally {
        fclose($f);
    }
}

$path = strtok($_SERVER['REQUEST_URI'] ?? '/', '?');
$query = ($_SERVER['QUERY_STRING'] ?? '') !== '' ? '?' . $_SERVER['QUERY_STRING'] : '';
$chosen = $_COOKIE['NEXT_LOCALE'] ?? '';

if ($chosen === 'en') $english = true;
elseif ($chosen === 'ru' || preg_match('/^\s*ru\b/i', $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '')) $english = false;
else {
    $country = country_of($_SERVER['REMOTE_ADDR'] ?? '', getenv('GEO_DB_TEST') ?: GEO_DB);
    $english = $country !== null && !in_array($country, RU_COUNTRIES, true);
}

if ($english || $path !== '/content/') {
    header('Cache-Control: private, no-store');
    header('Location: ' . ($english ? '/en/content/' : '/content/') . $query, true, 302);
    exit;
}

// Русская главная: тот же файл, что отдал бы сервер, с той же проверкой свежести.
$page = __DIR__ . '/content/index.html';
$etag = '"' . dechex(filesize($page)) . '-' . dechex(filemtime($page)) . '"';
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private, no-cache');
header('ETag: ' . $etag);
if (str_contains($_SERVER['HTTP_IF_NONE_MATCH'] ?? '', trim($etag, '"'))) {
    http_response_code(304);
    exit;
}
readfile($page);
