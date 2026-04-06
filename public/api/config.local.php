<?php
/**
 * Local configuration — DO NOT commit to version control
 * Copy this file and fill in your actual database credentials
 */
if (!defined('DB_HOST')) define('DB_HOST', 'localhost');
if (!defined('DB_NAME')) define('DB_NAME', 'immlbdc1_imegamart_new');
if (!defined('DB_USER')) define('DB_USER', 'immlbdc1_imegamartnew');
if (!defined('DB_PASS')) define('DB_PASS', 'QX%=m)u?!MSu[brU');
if (!defined('SITE_DOMAIN')) define('SITE_DOMAIN', 'https://imegamartbd.com');
if (!defined('SETUP_KEY')) define('SETUP_KEY', 'mySecretKey2024xyz');

// ── SMTP Configuration (Forgot Password) ──
if (!defined('SMTP_HOST')) define('SMTP_HOST', 'mail.imegamartbd.com');
if (!defined('SMTP_PORT')) define('SMTP_PORT', 465);
if (!defined('SMTP_USER')) define('SMTP_USER', 'forgotpass@imegamartbd.com');
if (!defined('SMTP_PASS')) define('SMTP_PASS', 'OgsXZa{jjGOmdn3$');
if (!defined('SMTP_ENCRYPTION')) define('SMTP_ENCRYPTION', 'ssl');
if (!defined('SMTP_FROM_EMAIL')) define('SMTP_FROM_EMAIL', 'forgotpass@imegamartbd.com');
if (!defined('SMTP_FROM_NAME')) define('SMTP_FROM_NAME', 'iMegaMart');

// ── SMTP Configuration (Welcome / Notification Emails) ──
if (!defined('SMTP_NOREPLY_HOST')) define('SMTP_NOREPLY_HOST', 'mail.imegamartbd.com');
if (!defined('SMTP_NOREPLY_PORT')) define('SMTP_NOREPLY_PORT', 465);
if (!defined('SMTP_NOREPLY_USER')) define('SMTP_NOREPLY_USER', 'no-reply@imegamartbd.com');
if (!defined('SMTP_NOREPLY_PASS')) define('SMTP_NOREPLY_PASS', '(gI7ZY!yOSw;2051L)');
if (!defined('SMTP_NOREPLY_ENCRYPTION')) define('SMTP_NOREPLY_ENCRYPTION', 'ssl');
if (!defined('SMTP_NOREPLY_FROM_EMAIL')) define('SMTP_NOREPLY_FROM_EMAIL', 'no-reply@imegamartbd.com');
if (!defined('SMTP_NOREPLY_FROM_NAME')) define('SMTP_NOREPLY_FROM_NAME', 'iMegaMart');
