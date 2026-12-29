import { getUserOrNull } from "@/lib/auth";
import { currentDate, isMonth } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { buildTransactionsCsv, loadExportRows } from "@/lib/finance/export";
import { getI18n } from "@/lib/i18n/server";

// Unduh transaksi milik pengguna yang sedang masuk sebagai CSV: semuanya, atau satu bulan saja.
//   GET /api/export/csv
//   GET /api/export/csv?month=2026-12

export async function GET(request: Request) {
  const { t, locale } = await getI18n();
  const user = await getUserOrNull();
  if (!user) return Response.json({ error: t("Belum masuk") }, { status: 401 });

  const asked = new URL(request.url).searchParams.get("month");
  const month = asked && isMonth(asked) ? asked : undefined;
  const db = getDb();
  let rows;
  try {
    rows = await loadExportRows(db, user.id, t, month);
  } catch (e) {
    console.error("export csv error", e);
    return Response.json({ error: t("Gagal mengambil data. Coba lagi.") }, { status: 500 });
  }

  return new Response(buildTransactionsCsv(rows, t, locale === "en" ? "," : ";"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="finara-transactions-${month ?? currentDate()}.csv"`,
      // Data pribadi: jangan disimpan cache perantara.
      "Cache-Control": "no-store",
    },
  });
}
