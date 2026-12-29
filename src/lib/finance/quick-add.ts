import { z } from "zod";
import { AiBusyError } from "@/lib/ai/gemini";
import { parseTransactions, QUICK_ADD_ITEMS, QUICK_ADD_MAX, type ParsedBill } from "@/lib/ai/parse";
import { AI_DAILY_LIMIT, takeAiQuota } from "@/lib/ai/usage";
import { currentDate, formatRupiah, slashDate, wibNoon } from "@/lib/dates";
import { getDb, inTurn } from "@/lib/db";
import type { T } from "@/lib/i18n/translate";
import { billInput, MAX_BILLS } from "./bill-input";
import { paidMessage, paymentSteps, splitPayments } from "./pay-bill";
import { cashAccount, listSources } from "./queries";
import { applySaving } from "./savings";
import { fundLabel } from "./sources";

/**
 * `bills`: ada tagihan yang dibuat atau dibayar, jadi form menampilkan tautan ke daftar tagihan.
 * `sources`: kalimatnya menyebut sumber dana yang belum tersimpan, jadi form menampilkan tautan untuk menambahkannya.
 * `savings`: ada setoran atau penarikan tabungan, jadi form menampilkan tautan ke Target.
 */
export type QuickAddState = { ok?: string; error?: string; bills?: boolean; sources?: boolean; savings?: boolean };

/** Pisahkan tagihan yang siap disimpan dari yang isinya kurang, sudah ada, atau melewati batas. */
function checkBills(existing: { name: string }[], parsed: ParsedBill[], t: T) {
  const bills: z.infer<typeof billInput>[] = [];
  const problems: string[] = [];
  const names = new Set(existing.map((b) => b.name.toLowerCase()));
  for (const b of parsed) {
    const { name } = b;
    if (names.has(name.toLowerCase())) {
      problems.push(t("{name} sudah ada di daftar tagihan, jadi tidak dibuat lagi.", { name }));
    } else if (b.amount === 0) {
      problems.push(t("{name} belum dibuat. Tambahkan nominal per bulannya.", { name }));
    } else if (b.dueDay === 0) {
      problems.push(t("{name} belum dibuat. Tambahkan tanggal jatuh temponya, mis. 'setiap tanggal 12'.", { name }));
    } else if (existing.length + bills.length >= MAX_BILLS) {
      problems.push(t("Maksimal 30 tagihan rutin."));
      break;
    } else {
      const valid = billInput.safeParse({ ...b, totalMonths: b.totalMonths || undefined, paidCount: b.totalMonths ? b.paidCount : 0 });
      if (valid.success) {
        bills.push(valid.data);
        names.add(name.toLowerCase());
      } else {
        problems.push(t("{name} belum dibuat. Tenor harus 2-120 bulan, tanggal 1-31, dan cicilan yang sudah dibayar kurang dari tenor.", { name }));
      }
    }
  }
  return { bills, problems };
}

/** Input cerdas: "makan siang 25 ribu, bensin 30rb" -> transaksi terstruktur lewat Gemini. */
export async function recordSentence(userId: string, input: unknown, t: T): Promise<QuickAddState> {
  const text = z.string().trim().min(2).max(QUICK_ADD_MAX).safeParse(input);
  if (!text.success) return { error: t("Tulis 2-{max} karakter, mis. 'makan siang 25 ribu'", { max: QUICK_ADD_MAX }) };

  const db = getDb();
  try {
    const [cash, sources, categories, registered, goals] = await Promise.all([
      cashAccount(db, userId),
      listSources(db, userId),
      db.category.findMany({ where: { userId } }),
      db.bill.findMany({ where: { userId }, orderBy: { createdAt: "asc" } }),
      db.goal.findMany({ where: { userId, finishedAt: null }, select: { id: true, name: true } }),
    ]);
    if (!cash) return { error: t("Sumber dana tidak ditemukan. Tutup halaman ini, lalu buka lagi.") };

    const quota = await takeAiQuota(db, userId, "quickadd", text.data);
    if (!quota) return { error: t("Batas {limit} input AI per hari tercapai.", { limit: AI_DAILY_LIMIT.quickadd }) };
    const today = currentDate();
    let result;
    try {
      result = await parseTransactions(text.data, categories, today, registered, sources, goals);
    } catch (e) {
      await quota.refund();
      throw e;
    }

    // Tidak dipotong diam-diam: pengguna bisa mengira semuanya sudah tercatat.
    if (result.count > QUICK_ADD_ITEMS) {
      return { error: t("Maksimal {max} transaksi sekali catat, sedangkan yang kamu tulis {count}. Belum ada yang tersimpan. Kurangi dulu, lalu kirim lagi.", { max: QUICK_ADD_ITEMS, count: result.count }) };
    }

    const { missingAmount, savings } = result;
    // `items` tinggal transaksi biasa; pembayaran tagihan terdaftar disimpan lewat jalur yang sama dengan tombol Bayar.
    const { payments, rest: items, problems: paymentProblems } = splitPayments(result.items, registered, today, t);
    const { bills, problems: billProblems } = checkBills(registered, result.bills, t);
    const problems = [...paymentProblems, ...billProblems];
    if (items.length === 0 && bills.length === 0 && payments.length === 0 && savings.length === 0) {
      return {
        error:
          problems.join(" ") ||
          (missingAmount
            ? t("Nominalnya belum ada. Tambahkan jumlahnya, mis. 'kopi 18 ribu'.")
            : t("Tidak ada transaksi yang terbaca. Coba tulis lebih jelas.")),
      };
    }

    // Sekaligus: kalau salah satu gagal, tidak ada yang tersimpan, jadi aman dikirim ulang.
    const billCategory = categories.find((c) => c.kind === "EXPENSE" && c.name === "Tagihan")?.id ?? null;
    const moved = await inTurn(db, userId, async (tx) => {
      if (items.length > 0) {
        await tx.transaction.createMany({
          data: items.map((item) => ({
            userId,
            accountId: item.source?.id ?? cash.id,
            method: item.method,
            categoryId: item.categoryId,
            type: item.type,
            amount: item.amount,
            note: item.note,
            occurredAt: wibNoon(item.date),
            source: "ai-text",
          })),
        });
      }
      if (bills.length > 0) {
        await tx.bill.createMany({ data: bills.map(({ totalMonths, paidCount, ...rest }) => ({ userId, ...rest, ...(totalMonths ? { totalMonths, paidCount } : {}) })) });
      }
      for (const { bill, item, month } of payments) {
        const accountId = item.source?.id ?? cash.id;
        for (const step of paymentSteps(tx, { userId, accountId, method: item.method, categoryId: billCategory, bill, amount: item.amount, at: wibNoon(item.date), month })) await step;
      }
      const results: { saved: boolean; text: string }[] = [];
      for (const [i, { kind, amount, goal, note, date }] of savings.entries()) {
        // Jam sekarang di tanggal itu, dan selalu berbeda, karena dua catatan berwaktu sama berarti pemindahan ke target.
        const at = new Date(Date.now() - (Date.parse(today) - Date.parse(date)) + i);
        const done = await applySaving(tx, userId, { kind, amount, note, goalId: goal?.id ?? null, move: false }, t, at);
        results.push({ saved: !done.error, text: `${formatRupiah(amount)}: ${done.error ?? done.ok}` });
      }
      return results;
    });
    // Penarikan yang melebihi isinya tidak dicatat. Bila tidak ada yang lain, kalimatnya dianggap gagal supaya bisa diperbaiki.
    const nothingSaved = items.length + bills.length + payments.length === 0 && moved.every((m) => !m.saved);
    if (nothingSaved) return { error: [...moved.map((m) => m.text), ...problems].join(" ") };

    // Tampilkan hasil bacaan AI, supaya salah nominal, tanggal, atau sumber dana langsung kelihatan.
    const detail = (item: (typeof result.items)[number]) =>
      [slashDate(item.date), fundLabel(item.source ?? { kind: "cash", name: "" }, item.method, t)].filter(Boolean).join(", ");
    const lines = items.map((item) => `${item.note || t(item.type === "INCOME" ? "Pemasukan" : "Pengeluaran")} ${formatRupiah(item.amount)} (${detail(item)})`);
    // Tiga atau lebih ditulis satu per baris supaya mudah diperiksa.
    const list = lines.length > 2 ? `\n${lines.join("\n")}` : lines.join(", ");
    const unknown = [...new Set([...items, ...payments.map((p) => p.item)].flatMap((item) => (item.unknownSource ? [item.unknownSource] : [])))];
    const messages = [
      ...(items.length > 0 ? [t("{count} transaksi dicatat: {list}.", { count: items.length, list })] : []),
      ...payments.map(({ bill, item }) => `${paidMessage(bill, t)} ${t("{amount} pada {date}.", { amount: formatRupiah(item.amount), date: detail(item) })}`),
      ...bills.map((b) => {
        const values = { name: b.name, amount: formatRupiah(b.amount), day: b.dueDay };
        return b.totalMonths
          ? t("Cicilan dibuat: {name}, {amount} per bulan, setiap tanggal {day}, tenor {months} bulan.", { ...values, months: b.totalMonths })
          : t("Tagihan rutin dibuat: {name}, {amount} per bulan, setiap tanggal {day}.", values);
      }),
      ...moved.map((m) => m.text),
      ...problems,
      ...(missingAmount ? [t("Yang tanpa nominal tidak dicatat.")] : []),
      ...unknown.map((name) => t("{name} belum ada di sumber danamu, jadi belum tertulis di riwayat.", { name })),
    ];
    return { ok: messages.join(" "), bills: bills.length > 0 || payments.length > 0, sources: unknown.length > 0, savings: savings.length > 0 };
  } catch (e) {
    console.error("recordSentence error", e);
    return {
      error:
        e instanceof AiBusyError
          ? t("Server AI sedang penuh. Kalimatmu masih ada di kolom. Coba lagi sebentar, atau pakai Isi manual.")
          : t("Gagal memproses input AI. Coba lagi."),
    };
  }
}

