<?php
declare(strict_types=1);

/**
 * Marlow Studio demo inquiry handler.
 * Accepts the site forms, blocks common spam, and emails the studio inbox.
 */

const RECIPIENT = 'hello@marlowstudio.com';
const MIN_SECONDS = 2;
const MAX_AGE_SECONDS = 172800;

function wants_json(): bool
{
    $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
    $requested = $_SERVER['HTTP_X_REQUESTED_WITH'] ?? '';
    return str_contains($accept, 'application/json') || $requested === 'fetch';
}

function respond(bool $ok, string $message, int $status = 200): void
{
    if (wants_json()) {
        http_response_code($ok ? $status : ($status === 200 ? 422 : $status));
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($ok) {
        render_page(true, $message);
    }
    render_page(false, $message);
}

function clean_line(string $value): string
{
    $value = trim($value);
    $value = str_replace(["\r", "\n", "%0a", "%0A", "%0d", "%0D"], '', $value);
    return $value;
}

function clean_text(string $value): string
{
    $value = trim(str_replace("\0", '', $value));
    return strip_tags($value);
}

function render_page(bool $success, string $message): void
{
    http_response_code($success ? 200 : 422);
    $title = $success ? 'Message received | Marlow Studio' : 'Message not sent | Marlow Studio';
    $heading = $success ? 'Your note is with the studio.' : 'That message did not send.';
    $safe = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');
    ?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <title><?php echo $title; ?></title>
  <link rel="stylesheet" href="assets/css/global.css">
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="index.html">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-text">
          <span class="brand-name">Marlow Studio</span>
          <span class="brand-tag">Private coaching</span>
        </span>
      </a>
      <a class="header-phone" href="tel:+15550142080">(555) 014-2080</a>
    </div>
  </header>
  <main id="main" class="thanks">
    <div class="wrap">
      <article class="thanks-card <?php echo $success ? 'form-success' : 'form-failure'; ?>">
        <p class="eyebrow"><?php echo $success ? 'Message received' : 'Please try again'; ?></p>
        <h1><?php echo $heading; ?></h1>
        <p><?php echo $safe; ?></p>
        <div class="btn-row">
          <a class="btn btn-primary" href="index.html">Back to home</a>
          <a class="btn btn-ghost" href="tel:+15550142080">Call (555) 014-2080</a>
        </div>
      </article>
    </div>
  </main>
  <footer class="site-footer">
    <div class="wrap footer-base">
      <span>&copy; <script>document.write(new Date().getFullYear());</script> Marlow Studio</span>
      <a href="https://www.netavation.com" style="font-size: 10pt; text-decoration: none; padding: 20px;"><strong>WebCare&trade;</strong> by Netavation</a>
    </div>
  </footer>
</body>
</html>
    <?php
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Location: contact.html');
    exit;
}

$honeypot = trim((string)($_POST['company'] ?? ''));
if ($honeypot !== '') {
    respond(true, 'Thank you. The studio has your note. If you would like to talk sooner, call (555) 014-2080.');
}

$started = (int)($_POST['form_started'] ?? 0);
if ($started > 0) {
    $elapsed = (int)(microtime(true) * 1000) - $started;
    if ($elapsed < MIN_SECONDS * 1000 || $elapsed > MAX_AGE_SECONDS * 1000) {
        respond(false, 'That form timed out. Please send it again, or call (555) 014-2080.', 422);
    }
}

$name = clean_line((string)($_POST['name'] ?? ''));
$email = clean_line((string)($_POST['email'] ?? ''));
$phone = clean_line((string)($_POST['phone'] ?? ''));
$interest = clean_line((string)($_POST['interest'] ?? 'Not specified'));
$message = clean_text((string)($_POST['message'] ?? ''));
$source = clean_line((string)($_POST['form_source'] ?? 'contact'));

$allowedInterests = [
    'Personal training course',
    'Nutrition and health coaching',
    'Strength and aging well',
    'Help me choose',
    'Other',
    'Not specified',
];
if (!in_array($interest, $allowedInterests, true)) {
    $interest = 'Not specified';
}
if (!in_array($source, ['home', 'contact'], true)) {
    $source = 'contact';
}

$errors = [];
if (strlen($name) < 2 || strlen($name) > 80) {
    $errors[] = 'Enter your name.';
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 120) {
    $errors[] = 'Enter a valid email address.';
}
$digits = preg_replace('/\D+/', '', $phone) ?? '';
if (strlen($digits) < 10 || strlen($digits) > 15) {
    $errors[] = 'Enter a phone number with at least 10 digits.';
}
if (strlen($message) < 10 || strlen($message) > 2000) {
    $errors[] = 'Share a few words about your goals.';
}
if (preg_match_all('/https?:\/\//i', $message) > 2) {
    $errors[] = 'Please remove extra links and send a short note.';
}

if ($errors) {
    respond(false, implode(' ', $errors), 422);
}

$body = "New Marlow Studio inquiry\n\n"
    . "Name: {$name}\n"
    . "Email: {$email}\n"
    . "Phone: {$phone}\n"
    . "Interest: {$interest}\n"
    . "Sent from: {$source} page\n\n"
    . "Message:\n{$message}\n";

$subject = 'New Marlow Studio inquiry from ' . $name;
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: Marlow Studio <' . RECIPIENT . '>',
    'Reply-To: ' . str_replace(['<', '>', '"'], '', $name) . ' <' . $email . '>',
];

$sent = mail(RECIPIENT, $subject, $body, implode("\r\n", $headers));

if (!$sent) {
    respond(false, 'The note could not be delivered just now. Please call (555) 014-2080 or email hello@marlowstudio.com.', 500);
}

respond(true, 'Thank you. The studio received your note and will be in touch. If you would like to talk sooner, call (555) 014-2080.');
