import { wibMonth } from "@/lib/dates";

// Hitungan target tabungan. Murni fungsi tanpa database, dipakai halaman Target, formulirnya, dan asisten AI.

export const MAX_GOALS = 12;
export const MAX_GOAL_AMOUNT = 2_000_000_000;
export const GOAL_NAME_MAX = 40;

const monthIndex = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));

/** Banyaknya bulan dari `from` sampai `to`, keduanya ikut dihitung. 0 bila `to` sudah lewat. */
export const monthsUntil = (from: string, to: string) => Math.max(0, monthIndex(to) - monthIndex(from) + 1);

/** Setoran per bulan supaya `amount` terkumpul sampai `dueMonth`. Dibulatkan ke atas ke ribuan, supaya mudah disetor. */
export const monthlyFor = (amount: number, month: string, dueMonth: string) =>
  Math.min(Math.max(0, amount), Math.ceil(Math.max(0, amount) / Math.max(1, monthsUntil(month, dueMonth)) / 1000) * 1000);

/**
 * reached = sudah terkumpul, late = tenggatnya lewat, behind = tertinggal dari rencana, onTrack = sesuai rencana,
 * open = tanpa tenggat, finished = dananya sudah dipakai.
 */
type GoalState = "reached" | "late" | "behind" | "onTrack" | "open" | "finished";

export type GoalItem = {
  id: string;
  name: string;
  emoji: string | null;
  target: number;
  saved: number;
  /** Isinya di awal bulan ini, sebelum setoran bulan ini. */
  before: number;
  remaining: number;
  percent: number;
  dueMonth: string | null;
  /** Setoran per bulan supaya tepat waktu. null bila tanpa tenggat, terlambat, atau sudah tercapai. */
  monthly: number | null;
  /** Bagian bulan ini yang belum disetor. */
  dueNow: number;
  state: GoalState;
};

type GoalRow = { id: string; name: string; emoji: string | null; target: number; dueMonth: string | null; createdAt: Date; finishedAt: Date | null };

/** `added` = setoran dikurangi penarikan pada `month`, yang sudah termasuk di `saved`. Isi awal target tidak termasuk. */
export function goalItem(goal: GoalRow, saved: number, added: number, month: string): GoalItem {
  const { id, name, emoji, target, dueMonth } = goal;
  const reached = saved >= target;
  const base = { id, name, emoji, target, saved, before: saved - added, dueMonth, remaining: Math.max(0, target - saved), percent: reached ? 100 : Math.floor((saved / target) * 100), monthly: null, dueNow: 0 };
  if (goal.finishedAt) return { ...base, remaining: 0, percent: 100, state: "finished" };
  if (reached) return { ...base, state: "reached" };
  if (!dueMonth) return { ...base, state: "open" };
  if (dueMonth < month) return { ...base, state: "late" };

  // Dihitung dari keadaan awal bulan, supaya angkanya tidak turun setiap kali menyetor.
  const monthly = monthlyFor(target - (saved - added), month, dueMonth);
  const started = wibMonth(goal.createdAt);
  const passed = monthsUntil(started, month) - 1;
  const planned = (target / monthsUntil(started, dueMonth)) * passed;
  return { ...base, monthly, dueNow: Math.min(base.remaining, Math.max(0, monthly - added)), state: saved < planned * 0.9 ? "behind" : "onTrack" };
}
