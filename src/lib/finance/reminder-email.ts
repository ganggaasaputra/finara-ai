import { formatRupiah } from "@/lib/dates";
import type { Locale } from "@/lib/i18n/config";
import type { T } from "@/lib/i18n/translate";
import { dueLabel, type Reminder } from "./reminders";

// Isi email pengingat tagihan. Murni fungsi: tidak mengirim apa pun dan tidak menyentuh database.
// HTML email memakai tabel dan gaya inline karena Gmail/Outlook tidak mendukung CSS modern.
// Teks diterjemahkan lewat t (bahasa tersimpan di pengaturan pengingat pengguna, bukan cookie).

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FONT = "'Segoe UI',Helvetica,Arial,sans-serif";

/** Warna status: merah bila terlambat, kuning bila hari ini atau besok, biru bila masih beberapa hari lagi. */
function tone(diff: number) {
  if (diff < 0) return { bar: "#d92d20", bg: "#fdecea", fg: "#b42318" };
  if (diff <= 1) return { bar: "#f59e0b", bg: "#fff4db", fg: "#9a5b00" };
  return { bar: "#304ffe", bg: "#eaebff", fg: "#304ffe" };
}

export function buildReminderEmail(reminders: Reminder[], t: T, locale: Locale, appUrl?: string) {
  const first = reminders[0];
  const subject =
    reminders.length === 1
      ? `${first.name} ${dueLabel(first.diff, t).toLowerCase()}`
      : t("{count} tagihan jatuh tempo atau terlambat", { count: reminders.length });

  const unpaid = reminders.filter((r) => r.payable);
  const total = unpaid.reduce((s, r) => s + r.amount, 0);
  const late = reminders.filter((r) => r.diff < 0).length;
  const link = appUrl ? `${appUrl.replace(/\/$/, "")}/spending?tab=tagihan` : null;
  // Catatan cicilan dibuat dari posisi cicilannya supaya ikut bahasa, bukan dari teks Indonesia di r.note.
  const note = (r: Reminder) => (r.plan ? t("Cicilan ke-{n} dari {total}", { n: r.plan.n, total: r.plan.total }) : null);
  const detail = (r: Reminder) => [dueLabel(r.diff, t), note(r)].filter(Boolean).join(", ");

  const count = reminders.length === 1 ? t("1 tagihan") : t("{count} tagihan", { count: reminders.length });
  const summary = late > 0 ? `${count}, ${t("{late} terlambat", { late })}` : count;
  // Teks pratinjau yang tampil di daftar kotak masuk, di samping subjek.
  const preheader = reminders
    .slice(0, 3)
    .map((r) => `${r.name} ${dueLabel(r.diff, t).toLowerCase()}`)
    .join(" · ");

  const text = [
    t("Halo, ini pengingat tagihanmu di Finara AI."),
    "",
    ...reminders.map((r) => `- ${r.name}: ${formatRupiah(r.amount)} (${detail(r)})`),
    ...(total > 0 ? ["", `${t("Total yang belum dibayar bulan ini")}: ${formatRupiah(total)}`] : []),
    ...(link ? ["", `${t("Buka dan catat pembayaran")}: ${link}`] : []),
    "",
    t("Matikan email ini kapan saja di Profil > Preferensi."),
  ].join("\n");

  const rows = reminders
    .map((r) => {
      const c = tone(r.diff);
      const rowNote = note(r);
      return `<tr><td style="padding:0 0 10px 0">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f8fc;border-radius:12px;border-left:4px solid ${c.bar}">
        <tr>
          <td style="padding:14px 16px;font-family:${FONT}">
            <div style="font-size:16px;font-weight:600;color:#1a1c2e;line-height:1.3">${escape(r.name)}</div>
            <div style="margin-top:8px"><span style="display:inline-block;background:${c.bg};color:${c.fg};font-size:12px;font-weight:600;line-height:1;padding:6px 10px;border-radius:999px">${escape(dueLabel(r.diff, t))}</span></div>
            ${rowNote ? `<div style="margin-top:8px;font-size:12px;color:#6b6f86">${escape(rowNote)}</div>` : ""}
          </td>
          <td align="right" valign="top" style="padding:14px 16px;font-family:${FONT};font-size:16px;font-weight:700;color:#1a1c2e;white-space:nowrap">${formatRupiah(r.amount)}</td>
        </tr>
      </table>
    </td></tr>`;
    })
    .join("\n");

  const button = link
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:12px auto 0"><tr><td align="center" bgcolor="#304ffe" style="border-radius:999px"><a href="${escape(link)}" style="display:inline-block;padding:14px 32px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${escape(t("Buka dan catat pembayaran"))}</a></td></tr></table>`
    : "";

  // Logo landscape di strip putih atas kartu. Gambar diambil dari alamat publik aplikasi (Gmail tidak
  // menampilkan gambar yang disematkan langsung). Tanpa APP_URL, hanya nama aplikasi yang tampil.
  const logoUrl = appUrl ? `${appUrl.replace(/\/$/, "")}/logo/finara-logo-landscape-email.png` : null;
  const brand = logoUrl
    ? `<img src="${escape(logoUrl)}" width="190" height="65" alt="Finara AI" style="display:block;border:0;outline:none;text-decoration:none;font-family:${FONT};font-size:18px;font-weight:700;color:#0f1b3d">`
    : `<div style="font-family:${FONT};font-size:20px;font-weight:700;color:#0f1b3d">Finara <span style="color:#304ffe">AI</span></div>`;

  const html = `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef0f7">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escape(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#eef0f7"><tr><td align="center" style="padding:28px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;background:#ffffff;border-radius:20px;overflow:hidden">
      <tr><td bgcolor="#ffffff" style="background:#ffffff;padding:20px 24px 16px">
        ${brand}
      </td></tr>
      <tr><td bgcolor="#304ffe" style="background:#304ffe;padding:24px 24px 26px;font-family:${FONT}">
        <div style="font-size:14px;color:#dfe4ff">${escape(total > 0 ? t("Belum dibayar bulan ini") : t("Pengingat tagihan"))}</div>
        <div style="margin-top:4px;font-size:34px;font-weight:700;line-height:1.15;color:#ffffff">${total > 0 ? formatRupiah(total) : escape(summary)}</div>
        <div style="margin-top:8px;font-size:14px;color:#dfe4ff">${escape(summary)}</div>
      </td></tr>
      <tr><td style="padding:24px 24px 8px;font-family:${FONT}">
        <div style="font-size:15px;color:#4b4f66;margin-bottom:14px">${escape(t("Ini tagihan yang perlu kamu perhatikan:"))}</div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>
        ${button}
      </td></tr>
      <tr><td style="padding:20px 24px 26px;font-family:${FONT};font-size:12px;line-height:1.5;color:#8a8ea5;text-align:center">
        ${escape(t("Tidak ada uang yang dikirim otomatis. Kamu yang mencatat pembayaran di aplikasi."))}<br>${escape(t("Matikan email ini kapan saja di Profil > Preferensi."))}
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  return { subject, html, text };
}
