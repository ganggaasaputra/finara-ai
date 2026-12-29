import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { afterBills, goalRoom } from "@/lib/finance/insight";
import { monthOverview } from "@/lib/finance/overview";
import { cashFlowScore } from "@/lib/finance/score";
import { getT } from "@/lib/i18n/server";
import { GoalBoard } from "./goal-board";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Target") };
}

/** Dana darurat yang wajar: tiga bulan pengeluaran, dibulatkan ke 100 ribu. */
const EMERGENCY_MONTHS = 3;

export default async function GoalsPage({
  searchParams,
}: {
  /** `setor` = id target yang formulir setornya langsung dibuka. `baru` membuka formulir target baru. */
  searchParams: Promise<{ setor?: string; baru?: string }>;
}) {
  const user = await requireUser();
  const { setor, baru } = await searchParams;
  const db = getDb();
  const [{ goals, facts, month }, score] = await Promise.all([monthOverview(db, user.id), cashFlowScore(db, user.id)]);
  return (
    <GoalBoard
      goals={goals.items}
      general={goals.general}
      balance={goals.balance}
      perMonth={goals.perMonth}
      dueNow={goals.dueNow}
      month={month}
      free={facts.income > 0 ? afterBills(facts) : null}
      room={goalRoom(facts)}
      usual={score.ready ? Math.floor((score.income - score.expense) / 10_000) * 10_000 : null}
      emergency={score.ready ? Math.ceil((score.expense * EMERGENCY_MONTHS) / 100_000) * 100_000 : null}
      open={setor ? { deposit: setor } : baru ? { create: baru } : null}
    />
  );
}
