import nodemailer from "nodemailer";

/**
 * Send password reset OTP via configured SMTP, or log securely on the server in local dev.
 */
export async function sendPasswordResetOtpEmail({ to, name, otp }) {
  const host = process.env.SMTP_HOST || "";
  const user = process.env.SMTP_USER || "";
  const pass = process.env.SMTP_PASS || "";
  const port = Number(process.env.SMTP_PORT || 587);
  const from = process.env.SMTP_FROM || user || "no-reply@gloriousacademy.com";

  if (host && user && pass) {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });

    await transporter.sendMail({
      from: `"Glorious Academy Security" <${from}>`,
      to,
      subject: "Glorious Academy — Password Reset Verification Code",
      text: `Hello ${name || "Student"},\n\nYour password reset verification code is: ${otp}\nThis code is valid for 10 minutes. Do not share this code with anyone.\n\nIf you did not request this, please ignore this email.`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#7c3aed;margin-top:0;">Glorious Academy Security</h2>
          <p>Hello <b>${name || "Student"}</b>,</p>
          <p>Use the verification code below to reset your password:</p>
          <div style="font-size:28px;font-weight:800;letter-spacing:6px;background:#f5f3ff;color:#6d28d9;padding:14px 20px;border-radius:10px;text-align:center;margin:16px 0;">
            ${otp}
          </div>
          <p style="font-size:13px;color:#64748b;">This code expires in <b>10 minutes</b>. Never share this code with anyone.</p>
        </div>
      `
    });
    return { deliveredViaEmail: true };
  }

  // Local fallback when SMTP is not configured: log only on the server console (never expose in API response)
  console.info(`[SECURITY][PASSWORD RESET] OTP for ${to}: ${otp} (valid for 10 minutes; configure SMTP_HOST/SMTP_USER/SMTP_PASS in .env to email directly)`);
  return { deliveredViaEmail: false };
}
