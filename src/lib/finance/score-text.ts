import { tr, type T } from "@/lib/i18n/translate";
import type { CashFlowScore, ScorePart } from "./score";

// Kalimat untuk Skor Cash Flow, dipakai halaman Skor, Beranda, dan Laporan.

type Ready = Extract<CashFlowScore, { ready: true }>;

export const LEVEL_LABEL = { strong: tr("Sangat sehat"), good: tr("Sehat"), fair: tr("Perlu dijaga"), weak: tr("Perlu dibenahi") } satisfies Record<Ready["level"], string>;

const PART_TITLE = { flow: tr("Arus kas"), trend: tr("Arah belanja"), bills: tr("Beban tagihan"), reserve: tr("Dana cadangan") } satisfies Record<ScorePart["id"], string>;

const percent = (value: number) => Math.round(value * 100);

/** Judul, penjelasan, dan halaman yang bisa memperbaiki bagian ini. */
export function partText(part: ScorePart, score: Ready, t: T, tag: string): { title: string; detail: string; href: string; action: string } {
  const title = t(PART_TITLE[part.id]);
  if (part.id === "flow") {
    const pct = percent(part.value);
    return {
      title,
      detail: pct > 100 ? t("Pengeluaranmu {pct}% dari pemasukan, jadi lebih besar dari yang masuk.", { pct }) : t("Kamu memakai {pct}% dari pemasukanmu.", { pct }),
      href: "/budget",
      action: t("Atur budget"),
    };
  }
  if (part.id === "trend") {
    const change = percent(part.value) - 100;
    return {
      title,
      detail:
        change > 3
          ? t("Belanja 30 hari terakhir naik {pct}% dari biasanya.", { pct: change })
          : change < -3
            ? t("Belanja 30 hari terakhir {pct}% lebih hemat dari biasanya.", { pct: -change })
            : t("Belanja 30 hari terakhir stabil."),
      href: "/spending?tab=keluar",
      action: t("Lihat pengeluaran"),
    };
  }
  if (part.id === "bills") {
    const share = t("Tagihan memakai {pct}% dari pemasukanmu.", { pct: percent(part.value) });
    return {
      title,
      detail: score.overdueBills > 0 ? `${share} ${t("Ada {count} yang terlambat.", { count: score.overdueBills })}` : share,
      href: "/transactions?jenis=tagihan#riwayat",
      action: t("Lihat tagihan"),
    };
  }
  const months = new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(part.value);
  return {
    title,
    detail: part.value < 0.05 ? t("Belum ada tabungan. Idealnya cukup untuk 3 bulan pengeluaran.") : part.value < 3 ? t("Tabunganmu cukup untuk {months} bulan. Idealnya 3 bulan.", { months }) : t("Tabunganmu cukup untuk {months} bulan.", { months }),
    href: part.value < 3 ? "/goals?baru=darurat" : "/goals",
    action: part.value < 3 ? t("Siapkan dana darurat") : t("Lihat target"),
  };
}

/** Yang masih kurang supaya skornya bisa dihitung. */
export function missingText(score: Extract<CashFlowScore, { ready: false }>, t: T): string {
  if (score.missing === "income") return t("Catat pemasukanmu dulu, misalnya gaji.");
  if (score.missing === "expense") return t("Catat pengeluaranmu dulu.");
  return t("Skormu muncul setelah {days} hari lagi mencatat.", { days: score.daysLeft });
}
