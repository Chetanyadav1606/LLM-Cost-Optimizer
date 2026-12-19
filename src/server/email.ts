import "server-only";
import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}
export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}

/** Resend sender; null when not configured (reports still save, email is skipped). */
export function createResendSender(apiKey: string | null, from: string | null): EmailSender | null {
  if (!apiKey || !from) return null;
  const resend = new Resend(apiKey);
  return {
    async send(m) {
      const { error } = await resend.emails.send({
        from,
        to: m.to,
        subject: m.subject,
        text: m.text,
        html: m.html,
      });
      if (error) throw new Error(`Email provider error: ${error.name}`);
    },
  };
}
