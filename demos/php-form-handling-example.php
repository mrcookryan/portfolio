<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require 'phpmailer/Exception.php';
require 'phpmailer/PHPMailer.php';
require 'phpmailer/SMTP.php';

// -----------------------------
// SPAM PROTECTION
// -----------------------------

// Honeypot: if filled, it's a bot
if (!empty($_POST['website'])) {
    exit; // silently drop
}

// Basic sanitization
function clean($value) {
    return trim(strip_tags($value));
}

// -----------------------------
// COLLECT FIELDS (MATCHING FORM)
// -----------------------------

$name        = clean($_POST['name'] ?? '');

$phone       = clean($_POST['phone'] ?? '');

$email       = clean($_POST['email'] ?? '');

$service     = clean($_POST['service'] ?? '');

$message_box = clean($_POST['message'] ?? '');

// -----------------------------
// REQUIRED FIELD CHECK
// -----------------------------

if (
    !$name || !$phone || !$email || !$service 
) {
    http_response_code(400);
    exit;
}

// -----------------------------
// COMPOSE EMAIL BODY
// -----------------------------

$message = <<<EOD
New Quote Request

Name: $name

Phone: $phone

Email: $email

Service: $service

Additional Notes:
$message_box
EOD;

// -----------------------------
// SEND EMAIL
// -----------------------------

$mail = new PHPMailer(true);

try {
    $mail->isSMTP();
    $mail->Host       = 'mail.example.com';
    $mail->SMTPAuth   = true;
    $mail->Username   = 'mailserver@example.com';
    $mail->Password   = 'pw123';
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
    $mail->Port       = 465;

    $mail->setFrom('mailserver@example.com', 'Form');
    $mail->addReplyTo($email, $name);
    $mail->addAddress('mail@example.com');

    $mail->Subject = 'New Request';
    $mail->Body    = $message;

    $mail->send();

    exit;

} catch (Exception $e) {
    http_response_code(500);
    error_log("Mailer error: " . $mail->ErrorInfo);
    exit;
}
?>
