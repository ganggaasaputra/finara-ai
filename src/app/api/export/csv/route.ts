import { getUserOrNull } from "@/lib/auth";
import { currentDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { buildTransactionsCsv, loadExportRows } from "@/lib/finance/export";
import { getI18n } from "@/lib/i18n/server";

// Unduh semua transaksi milik pengguna yang sedang masuk sebagai CSV.
//   GET /api/export/csv

export async function GET() {
  const { t, locale } = await getI18n();
  const user = await getUserOrNull();
  if (!user) return Response.json({ error: t("Belum masuk") }, { status: 401 });

  const db = getDb();
  let rows;
  try {
    rows = await loadExportRows(db, user.id, t);
  } catch (e) {
    console.error("export csv error", e);
    return Response.json({ error: t("Gagal mengambil data. Coba lagi.") }, { status: 500 });
  }

  return new Response(buildTransactionsCsv(rows, t, locale === "en" ? "," : ";"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="finara-transactions-${currentDate()}.csv"`,
      // Data pribadi: jangan disimpan cache perantara.
      "Cache-Control": "no-store",
    },
  });
}
