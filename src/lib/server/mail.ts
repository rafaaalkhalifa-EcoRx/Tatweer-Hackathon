import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type { Mail } from "./mail-templates";

let transport: Transporter | null = null;

export const mailEnabled = () => Boolean(process.env.SMTP_USER && process.env.SMTP_APP_PASSWORD);

/** Sends through the project's Gmail account when it is configured; otherwise does nothing. Never throws. */
export async function sendMail(to: string, mail: Mail): Promise<"sent" | "skipped" | "failed"> {
  if (!mailEnabled()) return "skipped";
  try {
    transport ??= nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_APP_PASSWORD },
    });
    await transport.sendMail({
      from: { name: "EcoRx", address: process.env.SMTP_USER! },
      to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
    });
    return "sent";
  } catch (e) {
    console.error("mail_failed", (e as Error).message);
    return "failed";
  }
}
