import { Resend } from "resend";

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<void> {
  const from = process.env.EMAIL_FROM || "KILS Platform <no-reply@kils.local>";

  if (!resend) {
    console.info("========================================");
    console.info("[KILS EMAIL MOCK MODE]");
    console.info(`To:      ${to}`);
    console.info(`From:    ${from}`);
    console.info(`Subject: ${subject}`);
    console.info(`Body:    ${text || html.replace(/<[^>]+>/g, " ")}`);
    console.info("========================================");
    return;
  }

  const { error } = await resend.emails.send({
    from,
    to,
    subject,
    html,
    text,
  });

  if (error) {
    console.error("[KILS EMAIL ERROR]", error);
    throw new Error("Failed to send transactional email.");
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Reset your KILS password",
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #1F2937;">
        <h2 style="color: #0A1330;">Kryzora Institute of Learning Skills (KILS)</h2>
        <p>We received a request to reset your password. This link expires in 30 minutes.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background: #0E7C86; color: #ffffff; padding: 10px 18px; border-radius: 6px; text-decoration: none; font-weight: 600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #6B7280;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
    text: `Reset your KILS password using this link (expires in 30 minutes): ${resetUrl}`,
  });
}

export async function sendHRApprovalEmail(to: string, name: string): Promise<void> {
  const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login`;
  await sendEmail({
    to,
    subject: "Your KILS HR account has been approved",
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #1F2937;">
        <h2 style="color: #0A1330;">Account Approved</h2>
        <p>Hello ${name},</p>
        <p>Your HR / Recruiter account on Kryzora Institute of Learning Skills (KILS) has been approved by an administrator.</p>
        <p style="margin: 24px 0;">
          <a href="${loginUrl}" style="background: #0E7C86; color: #ffffff; padding: 10px 18px; border-radius: 6px; text-decoration: none; font-weight: 600;">
            Sign in to HR Dashboard
          </a>
        </p>
      </div>
    `,
    text: `Hello ${name}, your KILS HR account has been approved. Sign in at: ${loginUrl}`,
  });
}

export async function sendContactNotificationEmail(params: {
  senderName: string;
  senderEmail: string;
  subjectLabel: string;
  message: string;
}): Promise<void> {
  const notifyEmail = process.env.CONTACT_NOTIFY_EMAIL;
  if (!notifyEmail) {
    console.info("[KILS CONTACT] CONTACT_NOTIFY_EMAIL not set; skipping outbound notification.");
    return;
  }

  await sendEmail({
    to: notifyEmail,
    subject: `[KILS Contact] ${params.subjectLabel} from ${params.senderName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; color: #1F2937;">
        <h2 style="color: #0A1330;">New Contact Us Submission</h2>
        <p><strong>From:</strong> ${params.senderName} (${params.senderEmail})</p>
        <p><strong>Subject:</strong> ${params.subjectLabel}</p>
        <hr style="border: 0; border-top: 1px solid #D8DEE6; margin: 16px 0;" />
        <p style="white-space: pre-wrap;">${params.message}</p>
      </div>
    `,
    text: `New KILS Contact from ${params.senderName} (${params.senderEmail}) [${params.subjectLabel}]:\n\n${params.message}`,
  });
}
