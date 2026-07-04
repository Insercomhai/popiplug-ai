import nodemailer from 'nodemailer';

let cachedTransport = null;

export function emailProviderConfig() {
  return {
    provider: process.env.EMAIL_PROVIDER || 'smtp',
    from: process.env.EMAIL_FROM || null,
    smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.EMAIL_FROM),
    host: process.env.SMTP_HOST || null,
    port: Number(process.env.SMTP_PORT || 587)
  };
}

export function renderPlainTextFallback(html = '') {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function getTransport() {
  const config = emailProviderConfig();
  if (!config.smtpConfigured) return null;
  if (!cachedTransport) {
    cachedTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: config.port,
      secure: config.port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
    });
  }
  return cachedTransport;
}

export async function sendTransactionalEmail({ to, subject, text, html, metadata = {} }) {
  const config = emailProviderConfig();
  const body = text || renderPlainTextFallback(html) || subject;
  if (!to || !subject) return { sent: false, provider: config.provider, message: 'missing_recipient_or_subject' };
  const transport = getTransport();
  if (!transport) return { sent: false, provider: 'not_configured', to, subject, preview: body, metadata };

  const info = await transport.sendMail({
    from: config.from,
    to,
    subject,
    text: body,
    html: html || undefined,
    headers: { 'X-PopiPlug-Notification': metadata.notificationId || metadata.templateCode || 'transactional' }
  });
  return { sent: true, provider: config.provider, messageId: info.messageId, accepted: info.accepted, rejected: info.rejected };
}
