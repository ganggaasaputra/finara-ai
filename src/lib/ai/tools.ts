import type { FunctionDeclaration } from "@google/genai";
import { z } from "zod";
import type { getDb } from "@/lib/db";
import { currentMonth, isMonth } from "@/lib/dates";
import {
  billsStatus,
  budgetStatus,
  compareMonths,
  monthlyTrend,
  monthTotals,
  recentTransactions,
  savingsSummary,
  spendingByCategory,
} from "@/lib/finance/queries";

type Db = ReturnType<typeof getDb>;

const month = z.string().refine(isMonth, "Format harus YYYY-MM");

const schemas = {
  get_month_summary: z.object({ month }),
  get_spending_by_category: z.object({ month }),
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
    name: "get_budget_status",
    description: "Status budget tiap kategori (limit, terpakai, sisa, persen) pada satu bulan.",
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
      "Tabungan user: saldo total, setoran bersih bulan tertentu, dan 5 catatan terakhir. " +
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
    description: "Daftar transaksi terbaru, opsional difilter nama kategori.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", description: "Maksimal 50, default 20" },
        category: { type: "string", description: "Nama kategori (opsional)" },
      },
    },
  },
];

/**
 * Eksekutor tool. userId diikat dari sesi login, BUKAN dari argumen model,
 * sehingga model tidak bisa membaca data user lain.
 */
export function buildToolRunner(db: Db, userId: string) {
  return async function run(name: string, rawArgs: unknown): Promise<unknown> {
    try {
      switch (name) {
        case "get_month_summary": {
          const a = schemas.get_month_summary.parse(rawArgs);
          return await monthTotals(db, userId, a.month);
        }
        case "get_spending_by_category": {
          const a = schemas.get_spending_by_category.parse(rawArgs);
          return await spendingByCategory(db, userId, a.month);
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
