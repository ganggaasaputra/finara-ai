import { z } from "zod";
import { checkupText, writeCheckup } from "@/lib/ai/checkup";
import { AiBusyError } from "@/lib/ai/gemini";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { currentDate, shiftDate } from "@/lib/dates";
import { getDb, type Db } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { savedReports, saveReport, type Saved } from "./ai-report";
import type { EntryResult } from "./entry";
import { financialPicture } from "./picture";
import { MIN_TRANSACTIONS, mondayOf, weekFacts, type WeekFacts } from "./week";

// Cek Finansial: satu tulisan per minggu, dari tujuh hari terakhir saat dibuat. Yang baru bisa dibuat tiap Senin.

const facts = z.object({
  from: z.string(),
  to: z.string(),
  count: z.number(),
  income: z.number(),
  expense: z.number(),
  previous: z.number(),
  days: z.array(z.object({ date: z.string(), total: z.number() })),
  categories: z.array(z.object({ category: z.string(), emoji: z.string().nullable(), total: z.number(), previous: z.number() })),
});
const report = checkupText.extend({ facts });
export type CheckupFacts = z.infer<typeof facts>;
export type Checkup = Saved<z.infer<typeof report>>;

export const savedCheckups = (db: Db, userId: string): Promise<Checkup[]> => savedReports(db, userId, "weekly", report);

/** Keadaan minggu ini. `week` diisi hanya bila tulisannya belum dibuat. */
export async function checkupStatus(db: Db, userId: string): Promise<{ current: Checkup | null; week: WeekFacts | null; older: Checkup[]; nextUpdate: string }> {
  const monday = mondayOf(currentDate());
  const saved = await savedCheckups(db, userId);
  const current = saved.find((c) => c.key === monday) ?? null;
  return {
    current,
    week: current ? null : await weekFacts(db, userId),
    older: saved.filter((c) => c.key !== monday),
    nextUpdate: shiftDate(monday, 7),
  };
}

/** Buat tulisan minggu ini. Bila sudah ada, tidak dibuat lagi sampai Senin berikutnya. */
export async function runCheckup(userId: string, t: T): Promise<EntryResult> {
  const db = getDb();
  const key = mondayOf(currentDate());
  let quota: Awaited<ReturnType<typeof takeAiQuota>> = null;
  try {
    if (await db.aiReport.findUnique({ where: { userId_kind_key: { userId, kind: "weekly", key } }, select: { id: true } })) return {};
    const week = await weekFacts(db, userId);
    if (week.count < MIN_TRANSACTIONS) return { error: t("Perlu {min} transaksi dalam 7 hari terakhir. Sekarang baru {count}.", { min: MIN_TRANSACTIONS, count: week.count }) };
    quota = await takeAiQuota(db, userId, "weekly", "");
    if (!quota) return { error: t("Batas {limit} percobaan per hari tercapai. Coba lagi besok.", { limit: AI_DAILY_LIMIT.weekly }) };
    const written = await writeCheckup(week, await financialPicture(db, userId));
    await saveReport(db, userId, "weekly", key, { ...written, facts: facts.parse(week) });
    return {};
  } catch (e) {
    await quota?.refund();
    console.error("runCheckup error", e);
    return { error: e instanceof AiBusyError ? t("Server AI sedang penuh. Coba lagi sebentar.") : t("Gagal membuat ringkasan. Coba lagi.") };
  }
}
