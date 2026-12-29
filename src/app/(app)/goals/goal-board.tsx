"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { FeatureHeader } from "@/components/feature-header";
import { ConfirmDelete } from "@/components/confirm-delete";
import { GoalIcon } from "@/components/feature-icons";
import { Spinner } from "@/components/form";
import Link from "@/components/link";
import { Modal, useSheet } from "@/components/modal";
import { useNotice } from "@/components/notice";
import { Alert, ChevronIcon, FitLine, Meter, PencilIcon, PlusIcon, TrashIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import type { GoalItem } from "@/lib/finance/goal-plan";
import type { GoalRoom } from "@/lib/finance/insight";
import { monthLabel } from "@/lib/finance/pace";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { completeGoal, deleteGoal } from "./actions";
import { GoalDeposit } from "./goal-deposit";
import { GOAL_EMOJI, GOAL_IDEAS, GoalForm } from "./goal-form";

type Props = {
  goals: GoalItem[];
  general: number;
  balance: number;
  perMonth: number;
  dueNow: number;
  month: string;
  /** Uang bulan ini setelah tagihan dan yang sudah ditabung. */
  free: number | null;
  room: GoalRoom | null;
  usual: number | null;
  emergency: number | null;
  /** Dialog yang langsung terbuka, dari tautan di halaman lain. */
  open: { deposit: string } | { create: string } | null;
};

type Sheet = { kind: "form"; goal?: GoalItem; idea?: { name: string; emoji: string; target?: number } } | { kind: "money"; goal: GoalItem; with: "deposit" | "withdraw" } | { kind: "finish"; goal: GoalItem };

const small = "btn min-h-9! px-4! text-[0.8125rem]!";

export function GoalBoard({ goals, general, balance, perMonth, dueNow, month, free, room, usual, emergency, open }: Props) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const [notice, saved] = useNotice();

  const ideaOf = (index: number) => ({ name: t(GOAL_IDEAS[index].name), emoji: GOAL_IDEAS[index].emoji, ...(index === 0 && emergency ? { target: emergency } : {}) });
  const [removing, startRemove] = useTransition();
  const sheet = useSheet<Sheet>(() => {
    if (!open) return null;
    if ("create" in open) return { kind: "form", idea: open.create === "darurat" ? ideaOf(0) : undefined };
    const goal = goals.find((g) => g.id === open.deposit && g.state !== "finished");
    return goal ? { kind: "money", goal, with: "deposit" } : null;
  });

  const router = useRouter();
  function closed() {
    sheet.closed();
    // Tanpa ini, memuat ulang halaman membuka dialognya lagi.
    if (open) router.replace("/goals", { scroll: false });
  }

  const active = goals.filter((g) => g.state !== "finished");
  const finished = goals.filter((g) => g.state === "finished");
  const inGoals = balance - general;
  const hasHistory = goals.length > 0 || balance > 0;

  const remove = (id: string) =>
    startRemove(async () => {
      const result = await attempt(deleteGoal(id), t);
      if (result.error) saved(result.error, "error");
      else saved(result.ok ?? "");
    });

  function status(g: GoalItem) {
    const until = g.dueMonth && monthLabel(g.dueMonth, tag);
    if (g.state === "reached") return { text: t("Tercapai"), tone: "font-medium text-gain" };
    if (g.state === "late") return { text: t("Lewat dari {month}", { month: until ?? "" }), tone: "font-medium text-over" };
    if (g.state === "behind") return { text: t("Tertinggal dari rencana, {month}", { month: until ?? "" }), tone: "font-medium text-warning" };
    return { text: until ? t("Sampai {month}", { month: until }) : t("Tanpa tenggat"), tone: "text-muted" };
  }

  function roomText() {
    if (room === "enough") return t("Uangmu cukup untuk sisanya.");
    if (room === "tight") return t("Cukup, asal belanja harianmu dikurangi.");
    if (free === null || free <= 0) return t("Uang bulan ini sudah habis untuk pengeluaran, tagihan, dan tabungan.");
    return t("Setelah tagihan, uangmu tinggal {amount}, belum cukup untuk sisanya.", { amount: formatRupiah(free) });
  }

  function next(g: GoalItem) {
    if (g.monthly === null) return t("Kurang {amount}", { amount: formatRupiah(g.remaining) });
    return g.dueNow > 0 ? t("Setor {amount} lagi bulan ini", { amount: formatRupiah(g.dueNow) }) : t("Setoran bulan ini sudah cukup");
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 md:max-w-none md:gap-5">
      <FeatureHeader title={t("Target")}>
        {active.length > 0 && (
          <button
            type="button"
            aria-label={t("Target baru")}
            onClick={() => sheet.open({ kind: "form" })}
            className="btn btn-primary min-h-10! px-0! max-md:w-10 md:px-5!"
          >
            <PlusIcon width={18} height={18} />
            <span className="max-md:sr-only">{t("Target baru")}</span>
          </button>
        )}
      </FeatureHeader>

      {notice}

      <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start md:gap-5">
        <div className="flex flex-col gap-4 md:col-start-2 md:row-start-1 md:gap-5">
          <section aria-label={t("Total tabungan")} className="rise glass-rim rounded-3xl bg-hero p-5 text-hero-ink">
            <p className="text-xs text-hero-sub md:text-sm">{t("Total tabungan")}</p>
            <p className="mt-1 font-display text-3xl font-semibold">
              <FitLine text={formatRupiah(balance)} />
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/20 pt-3 text-sm">
              <div>
                <dt className="text-xs text-hero-sub">{t("Di target")}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  <FitLine text={formatRupiah(inGoals)} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-hero-sub">{t("Tabungan umum")}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  <FitLine text={formatRupiah(general)} />
                </dd>
              </div>
            </dl>
          </section>

          {perMonth > 0 && (
            <section aria-label={t("Setoran bulan ini")} className="rise card p-4" style={{ animationDelay: "70ms" }}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h2 className="text-sm font-semibold">{t("Setoran bulan ini")}</h2>
                <p className="text-xs tabular-nums text-muted">{t("{spent} dari {limit}", { spent: formatRupiah(perMonth - dueNow), limit: formatRupiah(perMonth) })}</p>
              </div>
              <div className="mt-2">
                <Meter percent={((perMonth - dueNow) / perMonth) * 100} label={t("{pct} persen", { pct: Math.round(((perMonth - dueNow) / perMonth) * 100) })} tone={dueNow === 0 ? "bg-gain" : "bg-accent"} />
              </div>
              {room && <p className={`mt-2 text-xs ${room === "enough" ? "text-muted" : "text-warning"}`}>{roomText()}</p>}
            </section>
          )}

          {hasHistory && (
            <Link href="/transactions?jenis=tabungan#riwayat" className="rise -my-1 inline-flex items-center gap-1 self-start rounded-full py-1.5 text-sm font-medium text-accent max-md:hidden">
              {t("Riwayat tabungan")}
              <ChevronIcon width={14} height={14} />
            </Link>
          )}
        </div>

        <div className="flex flex-col gap-4 md:col-start-1 md:row-start-1 md:gap-5">
          {active.length === 0 ? (
            <section className="rise card flex flex-col items-center px-5 py-8 text-center" style={{ animationDelay: "70ms" }}>
              <GoalIcon width={44} height={44} className="text-accent" />
              <h2 className="mt-3 font-display text-lg font-semibold">{t("Mau menabung untuk apa?")}</h2>
              <p className="mt-1 max-w-sm text-pretty text-sm text-muted">{t("Pilih targetnya, lalu Finara menghitung setoran per bulannya.")}</p>
              <ul className="mt-5 grid w-full max-w-md grid-cols-4 gap-1 md:gap-2">
                {GOAL_IDEAS.map((g, i) => (
                  <li key={g.name}>
                    <button
                      type="button"
                      onClick={() => sheet.open({ kind: "form", idea: ideaOf(i) })}
                      className="flex h-full w-full flex-col items-center gap-1.5 rounded-2xl py-3 text-[0.6875rem] font-medium transition hover:bg-accent-soft active:scale-95 min-[400px]:text-xs"
                    >
                      <span aria-hidden="true" className="text-2xl leading-none">
                        {g.emoji}
                      </span>
                      <span className="w-full wrap-break-word">{t(g.name)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => sheet.open({ kind: "form" })} className="btn btn-primary mt-4">
                {t("Buat target sendiri")}
              </button>
            </section>
          ) : (
            <ul className="flex flex-col gap-4 md:gap-5">
              {active.map((g, i) => {
                const { text, tone } = status(g);
                const reached = g.state === "reached";
                return (
                  <li key={g.id} className="rise card p-4 md:p-5" style={{ animationDelay: `${80 + Math.min(i, 8) * 60}ms` }}>
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="grid w-9 shrink-0 place-items-center text-[1.625rem] leading-none">
                        {g.emoji ?? GOAL_EMOJI}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate font-display text-base font-semibold">{g.name}</h2>
                        <p className={`text-xs ${tone}`}>{text}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={t("Ubah target {name}", { name: g.name })}
                        onClick={() => sheet.open({ kind: "form", goal: g })}
                        className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-accent-soft hover:text-accent active:scale-90"
                      >
                        <PencilIcon width={16} height={16} />
                      </button>
                    </div>
                    <div className="mt-3">
                      <Meter percent={g.percent} label={t("{pct} persen", { pct: g.percent })} tone={reached ? "bg-gain" : "bg-accent"} delay={250 + i * 60} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted">
                      <p>
                        <span className="text-sm font-semibold tabular-nums text-ink">{formatRupiah(g.saved)}</span> {t("dari {amount}", { amount: formatRupiah(g.target) })}
                      </p>
                      <p className="tabular-nums">{g.percent}%</p>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-3">
                      <p className="min-w-0 flex-[1_1_9rem] text-xs text-muted">{reached ? t("Dananya sudah siap dipakai.") : next(g)}</p>
                      <div className="flex gap-2">
                        {reached && (
                          <button type="button" onClick={() => sheet.open({ kind: "money", goal: g, with: "withdraw" })} className={`${small} btn-quiet`}>
                            {t("Tarik")}
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={reached ? undefined : t("Setor ke {name}", { name: g.name })}
                          onClick={() => sheet.open(reached ? { kind: "finish", goal: g } : { kind: "money", goal: g, with: "deposit" })}
                          className={`${small} btn-primary`}
                        >
                          {reached ? t("Sudah dipakai") : t("Setor")}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {finished.length > 0 && (
            <section aria-labelledby="selesai">
              <h2 id="selesai" className="px-1 text-sm font-bold text-muted">
                {t("Selesai")}
              </h2>
              <ul className="card mt-2 divide-y divide-line px-4">
                {finished.map((g) => (
                  <li key={g.id} className="flex items-center gap-3 py-3">
                    <span aria-hidden="true" className="grid w-9 shrink-0 place-items-center text-[1.625rem] leading-none">
                      {g.emoji ?? GOAL_EMOJI}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold">{g.name}</p>
                    <p className="shrink-0 text-sm font-semibold tabular-nums text-gain">{formatRupiah(g.target)}</p>
                    <ConfirmDelete
                      onConfirm={() => remove(g.id)}
                      disabled={removing}
                      label={t("Hapus target {name}", { name: g.name })}
                      title={t("Hapus target?")}
                      description={t("Target {name} dihapus dari daftar.", { name: g.name })}
                      className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90 disabled:opacity-50"
                    >
                      <TrashIcon width={16} height={16} />
                    </ConfirmDelete>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {hasHistory && (
            <Link href="/transactions?jenis=tabungan#riwayat" className="-my-1 inline-flex items-center gap-1 self-start rounded-full py-1.5 text-sm font-medium text-accent md:hidden">
              {t("Riwayat tabungan")}
              <ChevronIcon width={14} height={14} />
            </Link>
          )}
        </div>
      </div>

      {sheet.value?.kind === "form" && (
        <GoalForm key={sheet.key} goal={sheet.value.goal} idea={sheet.value.idea} general={general} month={month} usual={usual} emergency={emergency} onSaved={saved} onClosed={closed} />
      )}
      {sheet.value?.kind === "money" && <GoalDeposit key={sheet.key} goal={sheet.value.goal} startWith={sheet.value.with} general={general} free={free} onSaved={saved} onClosed={closed} />}
      {sheet.value?.kind === "finish" && <FinishGoal key={sheet.key} goal={sheet.value.goal} onSaved={saved} onClosed={closed} />}
    </div>
  );
}

/** Menutup target yang tercapai setelah dananya dipakai. */
function FinishGoal({ goal, onSaved, onClosed }: { goal: GoalItem; onSaved: (message: string) => void; onClosed: () => void }) {
  const t = useT();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const finish = () =>
    start(async () => {
      setError("");
      const result = await attempt(completeGoal(goal.id), t);
      if (result.error) return setError(result.error);
      onSaved(result.ok ?? "");
      dialog.current?.close();
    });
  return (
    <Modal ref={dialog} title={t("Dana {name} sudah dipakai?", { name: goal.name })} description={t("{amount} keluar dari saldo tabunganmu. Pembeliannya tidak perlu dicatat lagi sebagai pengeluaran.", { amount: formatRupiah(goal.saved) })} onClosed={onClosed}>
      <div className="mt-5 flex flex-col gap-3">
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet flex-auto" onClick={() => dialog.current?.close()}>
            {t("Belum")}
          </button>
          <button type="button" className="btn btn-primary flex-[3_1_auto]" disabled={pending} onClick={finish}>
            {pending && <Spinner />}
            {t("Tandai selesai")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
