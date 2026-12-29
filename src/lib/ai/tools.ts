import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import type { Db } from "@/lib/db";
import { currentMonth, isDate, isMonth, shiftDate, wibDate } from "@/lib/dates";
import { savedCheckups } from "@/lib/finance/checkup";
import { savedConsultations } from "@/lib/finance/consult";
import { topicOf } from "@/lib/finance/consult-topics";
import { financialPicture } from "@/lib/finance/picture";
import {
  billsStatus,
  budgetStatus,
  compareMonths,
  monthlyTrend,
  monthTotals,
  recentTransactions,
  savingsSummary,
  spendingBetween,
  spendingByCategory,
} from "@/lib/finance/queries";

const month = z.string().refine(isMonth, "Format harus YYYY-MM");
const date = z.string().refine(isDate, "Format harus YYYY-MM-DD");
const MAX_RANGE_DAYS = 92;

const schemas = {
  get_month_summary: z.object({ month }),
  get_spending_by_category: z.object({ month }),
  get_spending_between: z
    .object({ from: date, to: date })
    .refine((a) => a.from <= a.to && a.to < shiftDate(a.from, MAX_RANGE_DAYS), `from tidak boleh setelah to, paling panjang ${MAX_RANGE_DAYS} hari`),
  get_budget_status: z.object({ month }),
  compare_months: z.object({ month_a: month, month_b: month }),
  get_monthly_trend: z.object({ months: z.number().int().min(2).max(12).default(6) }),
  get_savings: z.object({ month: month.optional() }),
  get_recent_transactions: z.object({
    limit: z.number().int().min(1).max(50).default(20),
    category: z.string().optional(),
  }),
} as const;

export const toolDeclarations: FunctionDeclaration[] = [
  {
    name: "get_financial_picture",
    description:
      "Keadaan keuangan user sekarang dalam satu panggilan: uang yang masih bebas dipakai setelah tagihan, tabungan, dan setoran target (free_to_spend), jatah belanja per hari (free_per_day; belanja harian yang biasa didahulukan dari setoran target, lalu dibatasi sisa budget), " +
      "pemasukan dan pengeluaran biasanya, rata-rata dan budget tiap kategori, tagihan, tabungan, target keuangan (goals) dengan setoran per bulannya, dan Skor Cash Flow (0-100; bagiannya: flow = pengeluaran dibanding pemasukan, " +
      "trend = arah belanja, bills = beban tagihan, reserve = tabungan cadangan). null berarti datanya belum cukup.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "get_saved_advice",
    description: "Tulisan yang sudah dibuat Finara untuk user: Cek Finansial mingguan terakhir (weekly_check) dan hasil konsultasi terakhir (consultations) beserta langkah-langkahnya.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "get_month_summary",
    description: "Total pemasukan, pengeluaran, dan selisih (net) pada satu bulan.",
    parametersJsonSchema: {
      type: "object",
      properties: { month: { type: "string", description: "Format YYYY-MM" } },
      required: ["month"],
    },
  },
  {
    name: "get_spending_by_category",
    description: "Pengeluaran per kategori pada satu bulan, diurutkan dari terbesar.",
    parametersJsonSchema: {
      type: "object",
      properties: { month: { type: "string", description: "Format YYYY-MM" } },
      required: ["month"],
    },
  },
  {
    name: "get_spending_between",
    description:
      "Pengeluaran pada rentang tanggal bebas, mis. hari ini, kemarin, minggu lalu, atau akhir pekan: total, rata-rata per hari, " +
      `per kategori, dan per hari. Paling panjang ${MAX_RANGE_DAYS} hari. Untuk satu hari, isi from dan to dengan tanggal yang sama. ` +
      "Untuk membandingkan minggu ini dengan minggu lalu, cukup panggil sekali dari Senin sampai hari ini: same_days_last_week sudah berisi hari yang sama minggu lalu beserta naik atau turunnya.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        from: { type: "string", description: "Tanggal pertama, format YYYY-MM-DD" },
        to: { type: "string", description: "Tanggal terakhir (ikut dihitung), format YYYY-MM-DD" },
      },
      required: ["from", "to"],
    },
  },
  {
    name: "get_budget_status",
    description: "Status budget tiap kategori (limit, terpakai, sisa, persen) pada satu bulan. Budget berlanjut tiap bulan sampai diubah atau dihapus.",
    parametersJsonSchema: {
      type: "object",
      properties: { month: { type: "string", description: "Format YYYY-MM" } },
      required: ["month"],
    },
  },
  {
    name: "compare_months",
    description: "Bandingkan pengeluaran dua bulan, total dan per kategori.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        month_a: { type: "string", description: "Bulan pembanding (YYYY-MM)" },
        month_b: { type: "string", description: "Bulan yang dilihat (YYYY-MM)" },
      },
      required: ["month_a", "month_b"],
    },
  },
  {
    name: "get_monthly_trend",
    description: "Tren pemasukan dan pengeluaran per bulan sampai bulan ini.",
    parametersJsonSchema: {
      type: "object",
      properties: { months: { type: "integer", description: "Jumlah bulan (2-12), default 6" } },
    },
  },
  {
    name: "get_savings",
    description:
      "Tabungan user: saldo total, setoran bersih bulan tertentu, dan 5 catatan terakhir (spent_on_goal = dana target yang sudah dipakai untuk targetnya). " +
      "Ini angka tabungan yang disetor user sendiri di aplikasi. Jangan samakan dengan selisih pemasukan dan pengeluaran.",
    parametersJsonSchema: {
      type: "object",
      properties: { month: { type: "string", description: "Format YYYY-MM, default bulan ini" } },
    },
  },
  {
    name: "get_bills",
    description:
      "Tagihan user bulan ini: nama, nominal, tanggal jatuh tempo, sudah dibayar atau belum, dan total yang belum dibayar. " +
      "Cicilan bertenor (kredit motor, dll) punya field installment: cicilan ke berapa, sisa bulan, sisa total, dan bulan cicilan terakhir.",
    parametersJsonSchema: { type: "object", properties: {} },
  },
  {
    name: "get_recent_transactions",
    description: "Daftar transaksi terbaru, opsional difilter nama kategori. paid_with = sumber dana dan cara bayarnya, mis. 'QRIS GoPay' atau 'Tunai'.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", description: "Maksimal 50, default 20" },
        category: { type: "string", description: "Nama kategori (opsional)" },
      },
    },
  },
];

/** Cukup versi Indonesianya, karena AI menjawab dalam bahasa pengguna. */
async function savedAdvice(db: Db, userId: string) {
  const [[check], consultations] = await Promise.all([savedCheckups(db, userId), savedConsultations(db, userId)]);
  return {
    weekly_check: check ? { made_on: wibDate(check.createdAt), ...check.content.text.id, numbers: check.content.facts } : null,
    consultations: consultations.slice(0, 3).map(({ topic, content, createdAt }) => ({
      topic: topicOf(topic).title,
      made_on: wibDate(createdAt),
      user_note: content.note,
      ...content.text.id,
      steps: content.steps.map((s) => s.text.id),
    })),
  };
}

/**
 * Eksekutor tool. userId diikat dari sesi login, BUKAN dari argumen model,
 * sehingga model tidak bisa membaca data user lain.
 */
export function buildToolRunner(db: Db, userId: string) {
  return async function run(name: string, rawArgs: unknown): Promise<unknown> {
    try {
      switch (name) {
        case "get_financial_picture":
          return await financialPicture(db, userId);
        case "get_saved_advice":
          return await savedAdvice(db, userId);
        case "get_month_summary": {
          const a = schemas.get_month_summary.parse(rawArgs);
          return await monthTotals(db, userId, a.month);
        }
        case "get_spending_by_category": {
          const a = schemas.get_spending_by_category.parse(rawArgs);
          return await spendingByCategory(db, userId, a.month);
        }
        case "get_spending_between": {
          const a = schemas.get_spending_between.parse(rawArgs);
          return await spendingBetween(db, userId, a.from, a.to);
        }
        case "get_budget_status": {
          const a = schemas.get_budget_status.parse(rawArgs);
          return await budgetStatus(db, userId, a.month);
        }
        case "compare_months": {
          const a = schemas.compare_months.parse(rawArgs);
          return await compareMonths(db, userId, a.month_a, a.month_b);
        }
        case "get_monthly_trend": {
          const a = schemas.get_monthly_trend.parse(rawArgs ?? {});
          return await monthlyTrend(db, userId, currentMonth(), a.months);
        }
        case "get_savings": {
          const a = schemas.get_savings.parse(rawArgs ?? {});
          return await savingsSummary(db, userId, a.month ?? currentMonth());
        }
        case "get_bills":
          return await billsStatus(db, userId);
        case "get_recent_transactions": {
          const a = schemas.get_recent_transactions.parse(rawArgs ?? {});
          return await recentTransactions(db, userId, a.limit, a.category);
        }
        default:
          return { error: `Tool tidak dikenal: ${name}` };
      }
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Gagal menjalankan tool" };
    }
  };
}
