import "server-only";

/**
 * Optional transactional email through Resend's HTTP API (works on Cloudflare Workers;
 * classic SMTP does not). Set RESEND_API_KEY and MAIL_FROM (a verified sender) to enable.
 */
export async function sendMail(to: string, subject: string, html: string): Promise<boolean> {
  const { RESEND_API_KEY, MAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !MAIL_FROM) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: MAIL_FROM, to, subject, html }),
    });
    if (!res.ok) console.error("[mailer] Resend responded", res.status);
    return res.ok;
  } catch (e) {
    console.error("[mailer] failed", e);
    return false;
  }
}
