import { z } from "zod";
import { adviseTopic, consultText } from "@/lib/ai/consult";
import { AiBusyError } from "@/lib/ai/gemini";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { getDb, type Db } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { savedReports, saveReport, type Saved } from "./ai-report";
import { CONSULT_NOTE_MAX, isTopic, needsNote, type ConsultTopic } from "./consult-topics";
import type { EntryResult } from "./entry";
import { financialPicture } from "./picture";

// Konsultan Keuangan: satu hasil terakhir untuk tiap topik.

const BILLS = "Tagihan";

/** Angka yang mendasari sarannya, supaya pengguna tahu saran itu dibuat dari keadaan yang mana. */
const basis = z.object({ income: z.number(), expense: z.number(), score: z.number().nullable() });
const consultation = consultText.extend({ note: z.string(), basis });
export type Consultation = Omit<Saved<z.infer<typeof consultation>>, "key"> & { topic: ConsultTopic };

export async function savedConsultations(db: Db, userId: string): Promise<Consultation[]> {
  const rows = await savedReports(db, userId, "consult", consultation);
  return rows.flatMap(({ key, ...rest }) => (isTopic(key) ? [{ topic: key, ...rest }] : []));
}

/** Konsultasi baru. Hasil lama untuk topik yang sama diganti. */
export async function consult(userId: string, topic: unknown, noteInput: unknown, t: T): Promise<EntryResult> {
  if (!isTopic(topic)) return { error: t("Pilih topiknya dulu.") };
  const note = z.string().trim().max(CONSULT_NOTE_MAX).safeParse(noteInput ?? "");
  if (!note.success) return { error: t("Ceritanya maksimal {max} karakter.", { max: CONSULT_NOTE_MAX }) };
  if (needsNote(topic) && note.data.length < 3) return { error: t("Tulis barangnya dan kira-kira harganya.") };
  const db = getDb();
  let quota: Awaited<ReturnType<typeof takeAiQuota>> = null;
  try {
    const [picture, categories] = await Promise.all([financialPicture(db, userId), db.category.findMany({ where: { userId, kind: "EXPENSE" }, select: { name: true } })]);
    if (picture.categories.length === 0 && picture.usual_income === 0) return { error: t("Catat beberapa transaksi dulu, supaya sarannya sesuai keadaanmu.") };
    quota = await takeAiQuota(db, userId, "consult", topic);
    if (!quota) return { error: t("Batas {limit} konsultasi per hari tercapai. Coba lagi besok.", { limit: AI_DAILY_LIMIT.consult }) };
    const names = categories.map((c) => c.name).filter((name) => name !== BILLS);
    const advice = await adviseTopic(topic, note.data, picture, names);
    const steps = advice.steps.map((step) => cleanStep(step, names));
    await saveReport(db, userId, "consult", topic, {
      ...advice,
      steps,
      note: note.data,
      basis: { income: picture.usual_income, expense: picture.usual_expense, score: picture.cash_flow_score?.score ?? null },
    });
    return {};
  } catch (e) {
    await quota?.refund();
    console.error("consult error", e);
    return { error: e instanceof AiBusyError ? t("Server AI sedang penuh. Coba lagi sebentar.") : t("Konsultasi gagal dimuat. Coba lagi.") };
  }
}

type Step = z.infer<typeof consultText>["steps"][number];

/** Tombol langkahnya hanya ada bila isinya benar-benar bisa dikerjakan; kalau tidak, langkahnya tinggal saran. */
function cleanStep(step: Step, categories: string[]): Step {
  const amount = Math.round(step.amount / 10_000) * 10_000;
  if (step.action === "budget") {
    const name = categories.find((c) => c.toLowerCase() === step.name.toLowerCase());
    return name && amount > 0 ? { ...step, name, amount } : { ...step, action: "none" };
  }
  if (step.action === "goal") return step.name.length >= 2 && step.name.length <= 40 && amount > 0 ? { ...step, amount } : { ...step, action: "none" };
  if (step.action === "saving") return { ...step, amount };
  return step;
}
