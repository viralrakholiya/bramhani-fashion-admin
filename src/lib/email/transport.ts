import nodemailer from "nodemailer";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromName?: string;
}

export interface SendEmailResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  fromName: string;
}

function getSmtpConfig(): SmtpConfig {
  const host = process.env.SMTP_HOST?.trim() || "";
  const rawPort = Number(process.env.SMTP_PORT || 587);
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587;
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const fromName = process.env.EMAIL_FROM_NAME?.trim() || "";

  return { host, port, user, pass, fromName };
}

function formatFromHeader(fromName: string, fromEmail: string): string {
  const safeName = fromName.replace(/["\r\n]/g, "").trim();
  const safeEmail = fromEmail.replace(/[\r\n<>]/g, "").trim();
  return safeName ? `"${safeName}" <${safeEmail}>` : safeEmail;
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]/g, " ").trim();
}

/**
 * Checks whether required SMTP environment variables are present.
 */
export function isSmtpConfigured(): boolean {
  const { host, user, pass } = getSmtpConfig();
  return Boolean(host && user && pass);
}

/**
 * Sends a transactional email via Nodemailer SMTP without throwing or logging secrets.
 */
export async function sendMail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  try {
    const to = sanitizeHeaderValue(input.to);
    if (!to) {
      return { ok: false, skipped: true, error: "Recipient email is missing." };
    }

    const { host, port, user, pass, fromName } = getSmtpConfig();
    if (!host || !user || !pass) {
      console.warn("[email] SMTP settings not configured; skipping email.");
      return {
        ok: false,
        skipped: true,
        error: "SMTP environment variables are not configured.",
      };
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    const senderName = fromName || input.fromName || "";
    await transporter.sendMail({
      from: formatFromHeader(senderName, user),
      to,
      subject: sanitizeHeaderValue(input.subject),
      html: input.html,
      text: input.text,
    });

    return { ok: true };
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message : "Failed to send email.";
    console.warn("[email] Failed to send email:", safeMsg);
    return {
      ok: false,
      error: safeMsg,
    };
  }
}
