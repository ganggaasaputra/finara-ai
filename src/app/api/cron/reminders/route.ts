import { wibDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { emailConfigured, sendEmail } from "@/lib/email";
import { buildReminderEmail } from "@/lib/finance/reminder-email";
import { upcomingBills } from "@/lib/finance/reminders";
import { isLocale } from "@/lib/i18n/config";
import { dictionaryFor } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/translate";

// Dipanggil penjadwal sekali sehari (jadwalnya di vercel.json).
// Mengirim satu email per pengguna yang menyalakan pengingat, bila ada tagihan terlambat atau jatuh tempo dalam 3 hari.
//   GET /api/cron/reminders          dengan header  Authorization: Bearer <CRON_SECRET>
//   GET /api/cron/reminders?dry=1    hanya melihat siapa yang akan menerima, tanpa mengirim

const WINDOW_DAYS = 3;

/** Bandingkan rahasia tanpa berhenti di karakter pertama yang beda. */
function isAuthorized(header: string | null, secret: string) {
  const got = header ?? "";
  const want = `Bearer ${secret}`;
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET belum diisi" }, { status: 503 });
  if (!isAuthorized(request.headers.get("authorization"), secret)) {
    return Response.json({ error: "Tidak diizinkan" }, { status: 401 });
  }

  const dry = new URL(request.url).searchParams.get("dry") === "1";
  if (!dry && !emailConfigured()) return Response.json({ error: "RESEND_API_KEY belum diisi" }, { status: 503 });

  const now = new Date();
  const today = wibDate(now);

  const db = getDb();
  const prefs = await db.reminderPref.findMany({
    where: { emailBills: true, OR: [{ lastSentOn: null }, { lastSentOn: { not: today } }] },
  });

  const out = { dry, checked: prefs.length, sent: 0, skipped: 0, failed: 0, errors: [] as string[], preview: [] as { items: string[] }[] };
  for (const pref of prefs) {
    try {
      const bills = await db.bill.findMany({ where: { userId: pref.userId } });
      const items = upcomingBills(bills, now, WINDOW_DAYS);
      if (items.length === 0) {
        out.skipped++;
        continue;
      }

      // Email ada di tabel auth Supabase. Koneksi Prisma memakai role database, jadi bisa dibaca langsung.
      const rows = await db.$queryRaw<{ email: string | null }[]>`select email from auth.users where id = ${pref.userId}::uuid`;
      const to = rows[0]?.email;
      if (!to) {
        out.skipped++;
        continue;
      }

      if (dry) {
        out.preview.push({ items: items.map((r) => `${r.name} (${r.diff})`) });
        continue;
      }

      // Bahasa dari pengaturan pengingat pengguna (penjadwal tidak punya cookie).
      const locale = isLocale(pref.locale) ? pref.locale : "id";
      const t = makeT(dictionaryFor(locale));
      const result = await sendEmail({ to, ...buildReminderEmail(items, t, locale, process.env.APP_URL) });
      if (result.ok) {
        await db.reminderPref.update({ where: { userId: pref.userId }, data: { lastSentOn: today } });
        out.sent++;
      } else {
        out.failed++;
        out.errors.push(result.error);
      }
    } catch (e) {
      // Gangguan pada satu pengguna tidak boleh membuat pengguna sesudahnya tidak diingatkan.
      console.error("pengingat gagal", e);
      out.failed++;
      out.errors.push("Gagal memproses satu pengguna");
    }
  }
  return Response.json(out);
}
