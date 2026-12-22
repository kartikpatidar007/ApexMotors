import nodemailer from 'nodemailer';

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SentEmailRecord extends EmailMessage {
  sentAt: string;
  transport: 'smtp' | 'dev_log';
  messageId?: string;
}

const recentSentEmails: SentEmailRecord[] = [];

export function getRecentSentEmails(): SentEmailRecord[] {
  return [...recentSentEmails];
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user, pass },
  });
}

export async function sendNotificationEmail(message: EmailMessage): Promise<SentEmailRecord> {
  const from = process.env.EMAIL_FROM || 'Apex Motors Dealership <noreply@apexmotors.example.com>';
  const transporter = getTransporter();

  if (!transporter) {
    const record: SentEmailRecord = {
      ...message,
      sentAt: new Date().toISOString(),
      transport: 'dev_log',
      messageId: `dev-${Date.now()}`,
    };
    recentSentEmails.unshift(record);
    if (recentSentEmails.length > 50) recentSentEmails.pop();
    console.info(`[Email:DevLog] To=${message.to} Subject="${message.subject}"`);
    return record;
  }

  const info = await transporter.sendMail({
    from,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });

  const record: SentEmailRecord = {
    ...message,
    sentAt: new Date().toISOString(),
    transport: 'smtp',
    messageId: info.messageId,
  };
  recentSentEmails.unshift(record);
  if (recentSentEmails.length > 50) recentSentEmails.pop();
  return record;
}
