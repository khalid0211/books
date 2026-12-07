import nodemailer from "nodemailer";

const DEFAULT_MAIL_FROM = "Book Catalog <no-reply@projectadvisor.cloud>";

async function sendEmail(email: string, subject: string, text: string, html?: string) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  const mailFrom = (process.env.MAIL_FROM || "").trim() || DEFAULT_MAIL_FROM;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) throw new Error("Email delivery is not configured.");
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST, port, secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  try {
    const info = await transport.sendMail({ from: mailFrom, to: email, subject, text, ...(html ? { html } : {}) });
    if (info.rejected?.length) {
      throw new Error(`relay rejected ${info.rejected.join(", ")} (${info.response || "no response"})`);
    }
    console.log(`[mail] email accepted by ${SMTP_HOST} for ${email} as ${mailFrom}: ${info.response || "no response"} (message ${info.messageId || "unknown"})`);
  } catch (error) {
    console.error(`[mail] could not send email to ${email} via ${SMTP_HOST}:${port} as ${mailFrom}:`, error);
    throw error;
  }
}

export async function sendLoginCode(email: string, code: string) {
  await sendEmail(
    email,
    "Your Book Catalog login code",
    `Your Book Catalog login code is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`,
    `<div style="font-family:system-ui,sans-serif"><p>Your Book Catalog login code is:</p><p style="font-size:30px;font-weight:700;letter-spacing:6px">${code}</p><p style="color:#555">It expires in 10 minutes. If you did not request this, ignore this email.</p></div>`,
  );
}

export async function sendLoanReminder(email: string, title: string, id: number, dueAt: Date) {
  await sendEmail(email, "Library book return reminder", `Please return "${title}" (B${String(id).padStart(6, "0")}). Its return date was ${dueAt.toUTCString()}. Please contact the librarian to arrange its return. Thank you.`);
}
