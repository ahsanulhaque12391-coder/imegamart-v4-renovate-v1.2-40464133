<?php
/**
 * SMTP Mailer Utility
 * Uses PHP sockets to send email via SMTP with TLS — no external libraries needed.
 * Falls back to PHP mail() only when SMTP is not configured.
 */

function sendEmail(string $to, string $subject, string $htmlBody, ?string $fromEmail = null, ?string $fromName = null): bool {
    if (defined('SMTP_HOST') && SMTP_HOST) {
        return sendViaSMTP($to, $subject, $htmlBody, $fromEmail, $fromName);
    }

    return sendViaPhpMail($to, $subject, $htmlBody, $fromEmail, $fromName);
}

function sendViaPhpMail(string $to, string $subject, string $htmlBody, ?string $fromEmail = null, ?string $fromName = null): bool {
    $domain = defined('SITE_DOMAIN') && SITE_DOMAIN !== '*' ? (parse_url(SITE_DOMAIN, PHP_URL_HOST) ?: 'localhost') : 'localhost';
    $fromEmail = $fromEmail ?: ('noreply@' . $domain);
    $fromName = $fromName ?: 'System';

    $headers = "MIME-Version: 1.0\r\n";
    $headers .= "Content-type: text/html; charset=UTF-8\r\n";
    $headers .= "From: {$fromName} <{$fromEmail}>\r\n";
    $headers .= "Reply-To: noreply@{$domain}\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";

    $sent = @mail($to, $subject, $htmlBody, $headers);
    if (!$sent) {
        serverLog("PHP mail() failed for: {$to}, subject: {$subject}", 'ERROR');
    } else {
        serverLog("PHP mail() accepted message for: {$to}, subject: {$subject}", 'INFO');
    }

    return $sent;
}

function sendViaSMTP(string $to, string $subject, string $htmlBody, ?string $fromEmail = null, ?string $fromName = null): bool {
    $host     = SMTP_HOST;
    $port     = defined('SMTP_PORT') ? (int)SMTP_PORT : 587;
    $username = defined('SMTP_USER') ? SMTP_USER : '';
    $password = defined('SMTP_PASS') ? SMTP_PASS : '';
    $encryption = defined('SMTP_ENCRYPTION') ? strtolower(SMTP_ENCRYPTION) : 'tls';

    $domain = defined('SITE_DOMAIN') && SITE_DOMAIN !== '*' ? (parse_url(SITE_DOMAIN, PHP_URL_HOST) ?: 'localhost') : 'localhost';
    $fromEmail = $fromEmail ?: (defined('SMTP_FROM_EMAIL') ? SMTP_FROM_EMAIL : ('noreply@' . $domain));
    $fromName  = $fromName  ?: (defined('SMTP_FROM_NAME') ? SMTP_FROM_NAME : 'System');

    try {
        // Connect
        $connectHost = ($encryption === 'ssl') ? "ssl://{$host}" : $host;
        $socket = @fsockopen($connectHost, $port, $errno, $errstr, 15);
        if (!$socket) {
            serverLog("SMTP connect failed: {$errstr} ({$errno})", 'ERROR');
            return false;
        }

        stream_set_timeout($socket, 15);

        // Read greeting
        $response = smtpRead($socket);
        if (substr($response, 0, 3) !== '220') {
            serverLog("SMTP greeting rejected: {$response}", 'ERROR');
            fclose($socket);
            return false;
        }

        // EHLO
        smtpCommand($socket, "EHLO {$domain}", '250');

        // STARTTLS for port 587
        if ($encryption === 'tls' && $port === 587) {
            smtpCommand($socket, "STARTTLS", '220');
            if (!stream_socket_enable_crypto($socket, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
                fclose($socket);
                serverLog("SMTP STARTTLS failed", 'ERROR');
                return false;
            }
            // Re-EHLO after TLS
            smtpCommand($socket, "EHLO {$domain}", '250');
        }

        // AUTH LOGIN
        if ($username && $password) {
            smtpCommand($socket, "AUTH LOGIN", '334');
            smtpCommand($socket, base64_encode($username), '334');
            smtpCommand($socket, base64_encode($password), '235');
        }

        // MAIL FROM
        smtpCommand($socket, "MAIL FROM:<{$fromEmail}>", '250');

        // RCPT TO
        smtpCommand($socket, "RCPT TO:<{$to}>", ['250', '251']);

        // DATA
        smtpCommand($socket, "DATA", '354');

        // Build message
        $boundary = md5(uniqid(time()));
        $message = "From: {$fromName} <{$fromEmail}>\r\n";
        $message .= "To: {$to}\r\n";
        $message .= "Reply-To: {$fromEmail}\r\n";
        $message .= "Subject: {$subject}\r\n";
        $message .= "MIME-Version: 1.0\r\n";
        $message .= "Content-Type: text/html; charset=UTF-8\r\n";
        $message .= "Date: " . date('r') . "\r\n";
        $message .= "Message-ID: <" . md5(uniqid()) . "@{$domain}>\r\n";
        $message .= "\r\n";
        $message .= $htmlBody;
        $message .= "\r\n.\r\n";

        fwrite($socket, $message);
        $response = smtpRead($socket);

        if (substr($response, 0, 3) !== '250') {
            serverLog("SMTP DATA rejected: {$response}", 'ERROR');
            fclose($socket);
            return false;
        }

        // QUIT
        smtpCommand($socket, "QUIT", '221');
        fclose($socket);

        serverLog("SMTP email sent to: {$to}, subject: {$subject}", 'INFO');
        return true;

    } catch (\Exception $e) {
        serverLog("SMTP error: " . $e->getMessage(), 'ERROR');
        if (isset($socket) && is_resource($socket)) fclose($socket);
        return false;
    }
}

function smtpCommand($socket, string $command, string|array $expectedCode): string {
    fwrite($socket, $command . "\r\n");
    $response = smtpRead($socket);
    $expectedCodes = is_array($expectedCode) ? $expectedCode : [$expectedCode];
    if (!in_array(substr($response, 0, 3), $expectedCodes, true)) {
        throw new \Exception("SMTP error: expected " . implode('/', $expectedCodes) . ", got: {$response}");
    }
    return $response;
}

function smtpRead($socket): string {
    $response = '';
    while ($line = fgets($socket, 512)) {
        $response .= $line;
        // Last line: code + space (not code + dash)
        if (isset($line[3]) && $line[3] === ' ') break;
        if (strlen($line) < 4) break;
    }
    return trim($response);
}