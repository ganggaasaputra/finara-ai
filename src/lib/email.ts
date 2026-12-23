// Pengirim email lewat Resend (HTTP biasa, tanpa library tambahan).
// Tanpa domain sendiri, Resend hanya mengirim dari onboarding@resend.dev ke email akun Resend-mu sendiri.
// Itu cukup untuk pemakaian pribadi. Untuk mengirim ke orang lain, verifikasi domain di resend.com/domains
// lalu isi EMAIL_FROM dengan alamat di domain itu.

export type Mail = { to: string; subject: string; html: string; text: string };
export type SendResult = { ok: true } | { ok: false; error: string };

const DEFAULT_FROM = "Finara AI <onboarding@resend.dev>";

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(mail: Mail): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, error: "RESEND_API_KEY belum diisi" };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || DEFAULT_FROM, ...mail, to: [mail.to] }),
    });
    if (res.ok) return { ok: true };
    // Hanya status dan pesan dari Resend; isi email dan alamat tujuan tidak ikut dicatat.
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, error: `Resend ${res.status}: ${body?.message ?? "gagal"}` };
  } catch {
    return { ok: false, error: "Tidak bisa menghubungi Resend" };
  }
}
