<?php
/**
 * Local configuration — DO NOT commit to version control
 * Copy this file and fill in your actual database credentials
 */
define('DB_HOST', 'localhost');
define('DB_NAME', 'immlbdc1_imegamart_db');
define('DB_USER', 'immlbdc1_ahsanulhridoy229');
define('DB_PASS', 'c&Nwjc)JZpLo{m@z');
define('SITE_DOMAIN', 'https://immbd.com');
define('SETUP_KEY', 'mySecretKey2024xyz');

// ── SMTP Configuration ──
// Create forgotpass@immbd.com in cPanel → Email Accounts first
define('SMTP_HOST', 'mail.immbd.com');       // Or your cPanel mail server
define('SMTP_PORT', 465);                     // 465 for SSL, 587 for TLS
define('SMTP_USER', 'forgotpass@immbd.com');
define('SMTP_PASS', 'YOUR_EMAIL_PASSWORD');   // ← Replace with actual password
define('SMTP_ENCRYPTION', 'ssl');             // 'ssl' for 465, 'tls' for 587
define('SMTP_FROM_EMAIL', 'forgotpass@immbd.com');
define('SMTP_FROM_NAME', 'iMegaMart');