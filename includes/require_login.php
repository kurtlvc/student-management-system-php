<?php
// require_login.php
// Include at the top of protected PHP pages to require an authenticated session.
// Assumes sessions are used and that login.php sets $_SESSION['logged_in'] = true
// and optionally $_SESSION['username'].
//
// Usage:
// require_once __DIR__ . '/require_login.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Basic check
if (empty($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    // Not authenticated — destroy any existing session state and redirect to login
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000,
            $params['path'], $params['domain'],
            $params['secure'], $params['httponly']
        );
    }
    session_destroy();

    // Redirect to login form
    header('Location: ./login.php');
    exit;
} 

// Optional: small session hijack protections
// Check that user agent and IP (optional and may cause issues behind proxies) match
if (isset($_SESSION['auth_meta'])) {
    $meta = $_SESSION['auth_meta'];
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    if (($meta['ua'] ?? '') !== $ua /*|| ($meta['ip'] ?? '') !== $ip*/) {
        // Metadata mismatch — forcibly logout
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000,
                $params['path'], $params['domain'],
                $params['secure'], $params['httponly']
            );
        }
        session_destroy();
        header('Location: ./login.php');
        exit;
    }
} else {
    // On first successful login, login.php should populate auth_meta like below:
    // $_SESSION['auth_meta'] = ['ua' => $_SERVER['HTTP_USER_AGENT'], 'ip' => $_SERVER['REMOTE_ADDR']];
    // To set it here if missing (optional):
    $_SESSION['auth_meta'] = [
        'ua' => $_SERVER['HTTP_USER_AGENT'] ?? '',
        // 'ip' => $_SERVER['REMOTE_ADDR'] ?? ''
    ];
}

// Renew session periodically to reduce fixation risk
// $max_idle = 30 * 60; // 30 minutes
// $now = time();
// if (!isset($_SESSION['last_activity'])) {
//     $_SESSION['last_activity'] = $now;
// }
// if ($now - $_SESSION['last_activity'] > $max_idle) {
//     // Idle timeout
//     $_SESSION = [];
//     if (ini_get('session.use_cookies')) {
//         $params = session_get_cookie_params();
//         setcookie(session_name(), '', time() - 42000,
//             $params['path'], $params['domain'],
//             $params['secure'], $params['httponly']
//         );
//     }
//     session_destroy();
//     header('Location: ./login.php?timeout=1');
//     exit;
// }
// $_SESSION['last_activity'] = $now;

// // Regenerate session id every N requests or time window
// if (!isset($_SESSION['created_time'])) {
//     $_SESSION['created_time'] = $now;
// }
// $regen_interval = 15 * 60; // 15 minutes
// if ($now - $_SESSION['created_time'] > $regen_interval) {
//     session_regenerate_id(true);
//     $_SESSION['created_time'] = $now;
// }
