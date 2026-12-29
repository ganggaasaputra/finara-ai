"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { AmountField, Collapse, Field, fieldLabel, QuickChip, SaveButton } from "@/components/form";
import { Modal, SheetActions } from "@/components/modal";
import { ChevronIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { formatRupiah, shiftMonth } from "@/lib/dates";
import { GOAL_NAME_MAX, monthlyFor, type GoalItem } from "@/lib/finance/goal-plan";
import { monthLabel } from "@/lib/finance/pace";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";
import { deleteGoal, saveGoal } from "./actions";

export const GOAL_EMOJI = "🎯";

/** Contoh target yang tinggal ditekan. Yang pertama nominalnya dihitung dari pengeluaran pengguna. */
export const GOAL_IDEAS = [
  { name: tr("Dana darurat"), emoji: "🐷" },
  { name: tr("Liburan"), emoji: "🏖️" },
  { name: tr("Laptop"), emoji: "💻" },
  { name: tr("Kendaraan"), emoji: "🛵" },
  { name: tr("Rumah"), emoji: "🏠" },
  { name: tr("Menikah"), emoji: "💍" },
  { name: tr("Umrah"), emoji: "🕋" },
  { name: tr("Pendidikan"), emoji: "🎓" },
];
const EMOJIS = [GOAL_EMOJI, ...GOAL_IDEAS.map((g) => g.emoji), "📱", "📷", "🎮", "🚗", "✈️", "👶", "🎁", "🛋️", "🏥", "🐾", "💰"];

/** Pilihan cepat tenggat, dalam bulan. */
const SPANS = [3, 6, 12, 24];
const MAX_MONTHS = 120;

type Props = {
  /** Terisi saat mengubah target yang sudah ada. */
  goal?: GoalItem;
  /** Isian awal target baru, dari contoh yang ditekan. */
  idea?: { name: string; emoji: string; target?: number };
  general: number;
  month: string;
  /** Sisa uang yang biasa dalam sebulan. null bila belum bisa dihitung. */
  usual: number | null;
  emergency: number | null;
  onSaved: (message: string) => void;
  onClosed: () => void;
};

/** Dialog buat atau ubah target. Setoran per bulannya langsung terlihat, jadi tenggatnya bisa disesuaikan sebelum disimpan. */
export function GoalForm({ goal, idea, general, month, usual, emergency, onSaved, onClosed }: Props) {
  const t = useT();
  const tag = INTL_TAG[useLocale()];
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(goal?.name ?? idea?.name ?? "");
  const [emoji, setEmoji] = useState(goal?.emoji ?? idea?.emoji ?? GOAL_EMOJI);
  const [picking, setPicking] = useState(false);
  const [target, setTarget] = useState(String(goal?.target ?? idea?.target ?? ""));
  const [due, setDue] = useState(goal ? (goal.dueMonth ?? "") : shiftMonth(month, 5));
  const [start, setStart] = useState("");
  const [error, setError] = useState("");
  const [pending, run] = useTransition();

  const amount = Number(target);
  const initial = Number(start);
  const tooMuch = initial > general;
  const months = Array.from({ length: MAX_MONTHS }, (_, i) => shiftMonth(month, i));
  if (due && !months.includes(due)) months.unshift(due);
  const rest = Math.max(0, amount - (goal ? goal.before : initial));
  const monthly = due && due >= month && rest > 0 ? monthlyFor(rest, month, due) : null;
  const heavy = monthly !== null && usual !== null && monthly > Math.max(0, usual);
  const ready = name.trim().length >= 2 && amount >= 1000 && !tooMuch;

  function choose(next: (typeof GOAL_IDEAS)[number], index: number) {
    setName(t(next.name));
    setEmoji(next.emoji);
    if (index === 0 && emergency && !target) setTarget(String(emergency));
  }

  function finish(action: Promise<{ ok?: string; error?: string }>) {
    setError("");
    run(async () => {
      const result = await attempt(action, t);
      if (result.error) return setError(result.error);
      onSaved(result.ok ?? "");
      dialog.current?.close();
    });
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || pending) return;
    const fd = new FormData();
    if (goal) fd.set("id", goal.id);
    fd.set("name", name);
    fd.set("emoji", emoji);
    fd.set("target", target);
    fd.set("dueMonth", due);
    fd.set("fromSavings", start || "0");
    finish(saveGoal(fd));
  }

  return (
    <Modal ref={dialog} title={goal ? t("Ubah target") : t("Target baru")} onClosed={onClosed}>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        {!goal && (
          <div className="flex flex-wrap gap-2">
            {GOAL_IDEAS.map((g, i) => (
              <QuickChip key={g.name} active={name === t(g.name)} onClick={() => choose(g, i)}>
                <span aria-hidden="true" className="mr-1">
                  {g.emoji}
                </span>
                {t(g.name)}
              </QuickChip>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <button
            type="button"
            aria-expanded={picking}
            aria-controls={`${id}-emoji`}
            aria-label={t("Ganti ikon {emoji}", { emoji })}
            onClick={() => setPicking((v) => !v)}
            className={`grid h-[50px] w-[50px] shrink-0 place-items-center rounded-2xl border bg-surface text-2xl transition active:scale-90 ${picking ? "border-accent ring-4 ring-accent/15" : "border-line"}`}
          >
            {emoji}
          </button>
          <div className="min-w-0 flex-1">
            <Field id={`${id}-name`} label={t("Nama target")} value={name} onChange={(e) => setName(e.target.value)} maxLength={GOAL_NAME_MAX} placeholder={t("Misalnya laptop baru")} />
          </div>
        </div>
        <Collapse id={`${id}-emoji`} open={picking} className="-m-1 p-1">
          <div role="group" aria-label={t("Ikon")} className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5">
            {EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                aria-label={e}
                aria-pressed={e === emoji}
                onClick={() => {
                  setEmoji(e);
                  setPicking(false);
                }}
                className={`grid aspect-square place-items-center rounded-xl text-xl transition active:scale-90 ${e === emoji ? "bg-accent-soft ring-2 ring-accent" : "bg-paper"}`}
              >
                {e}
              </button>
            ))}
          </div>
        </Collapse>

        <div>
          <AmountField id={`${id}-target`} label={t("Dana yang dibutuhkan")} value={target} onChange={setTarget} />
          {name === t(GOAL_IDEAS[0].name) && emergency !== null && (
            <div className="mt-2 flex flex-wrap gap-2">
              <QuickChip active={amount === emergency} onClick={() => setTarget(String(emergency))}>
                {t("3 bulan pengeluaranmu: {amount}", { amount: formatRupiah(emergency) })}
              </QuickChip>
            </div>
          )}
        </div>

        <div>
          <label htmlFor={`${id}-due`} className={fieldLabel}>
            {t("Tercapai pada")}
          </label>
          <div className="relative mt-2">
            <select
              id={`${id}-due`}
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="h-[50px] w-full cursor-pointer appearance-none rounded-2xl border border-line bg-surface pl-4 pr-10 text-base transition focus-visible:border-accent"
            >
              <option value="">{t("Tanpa tenggat")}</option>
              {months.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m, tag)}
                </option>
              ))}
            </select>
            <ChevronIcon width={14} height={14} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-muted" />
          </div>
          <div className="mt-2 grid grid-cols-4 gap-2 *:px-1!">
            {SPANS.map((n) => (
              <QuickChip key={n} active={due === shiftMonth(month, n - 1)} onClick={() => setDue(shiftMonth(month, n - 1))}>
                {t("{n} bulan", { n })}
              </QuickChip>
            ))}
          </div>
        </div>

        {!goal && general > 0 && (
          <div>
            <AmountField id={`${id}-start`} label={t("Isi awal dari tabungan umum (opsional)")} value={start} onChange={setStart} />
            {tooMuch ? (
              <p className="rise mt-2 text-xs text-over">{t("Tabungan umummu tidak sebanyak itu.")}</p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                <QuickChip active={initial > 0 && initial === Math.min(general, amount || general)} onClick={() => setStart(String(Math.min(general, amount || general)))}>
                  {t("Pakai {amount}", { amount: formatRupiah(Math.min(general, amount || general)) })}
                </QuickChip>
              </div>
            )}
          </div>
        )}

        {monthly !== null && (
          <div className={`rounded-2xl p-3 text-sm ${heavy ? "bg-warning-soft text-warning" : "bg-accent-soft"}`} aria-live="polite">
            <p>
              {t("Setor sekitar {amount} per bulan.", { amount: formatRupiah(monthly) })}
              {heavy &&
                ` ${usual > 0 ? t("Sisa uangmu biasanya {usual} per bulan, jadi tenggat yang lebih jauh lebih aman.", { usual: formatRupiah(usual) }) : t("Belakangan ini pengeluaranmu menghabiskan pemasukan, jadi benahi dulu di Budget.")}`}
            </p>
          </div>
        )}

        <SheetActions error={error}>
          <SaveButton disabled={!ready} pending={pending} saved={false}>
            {goal ? t("Simpan perubahan") : t("Buat target")}
          </SaveButton>
        </SheetActions>
        {goal && (
          <ConfirmDelete
            onConfirm={() => finish(deleteGoal(goal.id))}
            disabled={pending}
            label={t("Hapus target {name}", { name: goal.name })}
            title={t("Hapus target?")}
            description={goal.saved > 0 ? t("{amount} di dalamnya kembali ke tabungan umum.", { amount: formatRupiah(goal.saved) }) : t("Target {name} dihapus dari daftar.", { name: goal.name })}
            className="-mt-1 self-center rounded-full px-4 py-2 text-sm font-medium text-over transition hover:bg-over-soft active:scale-95 disabled:opacity-50"
          >
            {t("Hapus target")}
          </ConfirmDelete>
        )}
      </form>
    </Modal>
  );
}
