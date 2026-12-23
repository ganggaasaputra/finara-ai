import { getUserOrNull } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { buildTransactionsCsv, loadExportRows } from "@/lib/finance/export";
import { getI18n } from "@/lib/i18n/server";

// Unduh semua transaksi milik pengguna yang sedang masuk sebagai CSV.
//   GET /api/export/csv

export async function GET() {
  const user = await getUserOrNull();
  if (!user) return Response.json({ error: "Tidak diizinkan" }, { status: 401 });

  const { t, locale } = await getI18n();
  const db = getDb();
  let rows;
  try {
    rows = await loadExportRows(db, user.id);
  } catch (e) {
    console.error("export csv error", e);
    return Response.json({ error: "Gagal mengambil data" }, { status: 500 });
  }

  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  return new Response(buildTransactionsCsv(rows, t, locale === "en" ? "," : ";"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="finara-transactions-${today}.csv"`,
      // Data pribadi: jangan disimpan cache perantara.
      "Cache-Control": "no-store",
    },
  });
}
