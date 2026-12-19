<?php
declare(strict_types=1);
// IHC deployment: /iskra/daily-players.php. Only aggregate counts are public.
ini_set('display_errors', '0');
const GAME_ORIGIN = 'https://artemn13d-afk.github.io';
function finish(int $status, ?array $value = null): void {
    http_response_code($status);
    if ($value !== null) echo json_encode($value);
    exit;
}
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Vary: Origin');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($origin === GAME_ORIGIN) {
    header('Access-Control-Allow-Origin: ' . GAME_ORIGIN);
}
if ($method === 'OPTIONS') {
    if ($origin !== GAME_ORIGIN) finish(403);
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 900');
    finish(204);
}
if ($method !== 'GET' && $method !== 'POST') finish(405);
if ($origin !== '' && $origin !== GAME_ORIGIN) finish(403);
$id = null;
$cap = 200000;
if ($method === 'POST') {
    if ($origin !== GAME_ORIGIN) finish(403);
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    if ($ua === '' || preg_match('/bot\b|spider|crawler|headless|playwright|puppeteer|selenium|curl\/|python|GPTBot|ChatGPT|OAI-SearchBot/i', $ua)) finish(403);
    if (!preg_match('/^application\/json(?:\s*;|$)/i', $_SERVER['CONTENT_TYPE'] ?? '')) finish(415);
    $raw = file_get_contents('php://input', false, null, 0, 100);
    $data = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($data) || count($data) !== 1 || !is_string($data['id'] ?? null) || !preg_match('/\A[a-f0-9]{32}\z/', $data['id'])) finish(400);
    $id = $data['id'];
}
// Prefer an account-private directory; virtual hosting can restrict PHP to this site.
$docRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
$candidates = [];
if ($docRoot && $docRoot !== '/') $candidates[] = dirname($docRoot, 2) . '/.iskra-daily-players';
$candidates[] = __DIR__ . '/.iskra-daily-data';
$lock = false;
foreach ($candidates as $dir) {
    if (!@is_dir($dir) && !@mkdir($dir, 0700, true) && !@is_dir($dir)) continue;
    $lock = @fopen($dir . '/daily-lock.php', 'c');
    if ($lock !== false) break;
}
if (!$lock || !flock($lock, LOCK_EX)) finish(503, ['error' => 'storage_unavailable']);
$prefix = "<?php http_response_code(404); exit; __halt_compiler(); ?>\n";
$now = new DateTimeImmutable('now', new DateTimeZone('Europe/Moscow'));
$day = $now->format('Y-m-d');
$file = $dir . '/daily-state.php';
$state = ['day' => $day, 'players' => []];
if (is_file($file)) {
    $stored = @file_get_contents($file);
    $old = is_string($stored) && strncmp($stored, $prefix, strlen($prefix)) === 0
        ? json_decode(substr($stored, strlen($prefix)), true) : null;
    if (!is_array($old) || !is_array($old['players'] ?? null)) finish(503);
    if (($old['day'] ?? '') === $day) $state = $old;
    else if (!@unlink($file)) finish(503); // discard yesterday's identifiers
}
if ($id !== null) {
    $key = hash('sha256', $day . ':' . $id);
    if (!isset($state['players'][$key])) {
        if (count($state['players']) >= $cap) finish(503);
        $state['players'][$key] = true;
        $tmp = $dir . '/daily-next.php';
        if (@file_put_contents($tmp, $prefix . json_encode($state)) === false || !@chmod($tmp, 0600) || !@rename($tmp, $file)) finish(503);
    }
}
$count = count($state['players']);
flock($lock, LOCK_UN);
fclose($lock);
finish(200, ['day' => $day, 'count' => $count, 'asOf' => $now->getTimestamp() * 1000, 'resetAt' => $now->modify('tomorrow')->setTime(0, 0)->getTimestamp() * 1000]);
