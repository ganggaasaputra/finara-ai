"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { AmountField, Field, fieldLabel, QuickChip, SaveButton, Segmented, Switch } from "@/components/form";
import { Modal, SheetActions } from "@/components/modal";
import { attempt } from "@/lib/attempt";
import { formatRupiah } from "@/lib/dates";
import type { GoalItem } from "@/lib/finance/goal-plan";
import { useT } from "@/lib/i18n/provider";
import { saveToGoal } from "./actions";

type Props = {
  goal: GoalItem;
  startWith?: "deposit" | "withdraw";
  general: number;
  /** Uang yang masih bebas bulan ini. null bila pemasukannya belum dicatat. */
  free: number | null;
  onSaved: (message: string) => void;
  onClosed: () => void;
};

/** Dialog setor ke target atau tarik dari target. Uangnya bisa juga dipindahkan dari atau ke tabungan umum. */
export function GoalDeposit({ goal, startWith = "deposit", general, free, onSaved, onClosed }: Props) {
  const t = useT();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState(startWith);
  const [amount, setAmount] = useState(startWith === "deposit" && goal.dueNow > 0 ? String(goal.dueNow) : "");
  const [note, setNote] = useState("");
  const [move, setMove] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const withdraw = kind === "withdraw";
  const value = Number(amount);
  const limit = withdraw ? goal.saved : move ? general : Infinity;
  const tooMuch = value > limit;
  const suggestions = withdraw
    ? [{ text: t("Semuanya"), amount: goal.saved }]
    : [
        { text: t("Bagian bulan ini"), amount: goal.dueNow },
        { text: t("Sampai tercapai"), amount: goal.remaining },
      ];

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!(value > 0) || tooMuch || pending) return;
    const fd = new FormData();
    fd.set("goalId", goal.id);
    fd.set("kind", kind);
    fd.set("amount", amount);
    fd.set("note", note);
    fd.set("move", move ? "1" : "");
    setError("");
    start(async () => {
      const result = await attempt(saveToGoal(fd), t);
      if (result.error) return setError(result.error);
      onSaved(result.ok ?? "");
      dialog.current?.close();
    });
  }

  return (
    <Modal ref={dialog} title={goal.name} description={t("{saved} dari {target} terkumpul", { saved: formatRupiah(goal.saved), target: formatRupiah(goal.target) })} onClosed={onClosed}>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        {goal.saved > 0 && goal.state !== "reached" && (
          <Segmented
            label={t("Jenis")}
            value={kind}
            onChange={(next) => {
              setKind(next);
              setAmount("");
              setMove(false);
            }}
            options={[
              { value: "deposit", text: t("Setor") },
              { value: "withdraw", text: t("Tarik") },
            ]}
          />
        )}

        <div>
          <AmountField id={`${id}-amount`} label={t("Jumlah")} value={amount} onChange={setAmount} />
          {tooMuch && <p className="rise mt-2 text-xs text-over">{withdraw ? t("Isi target {name} hanya {amount}.", { name: goal.name, amount: formatRupiah(goal.saved) }) : t("Tabungan umummu tidak sebanyak itu.")}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map(
              (s, i) =>
                s.amount > 0 &&
                s.amount !== suggestions[i - 1]?.amount && (
                  <QuickChip key={s.text} active={value === s.amount} onClick={() => setAmount(String(s.amount))}>
                    {s.text}: {formatRupiah(s.amount)}
                  </QuickChip>
                ),
            )}
          </div>
        </div>

        {(withdraw || general > 0) && (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{withdraw ? t("Kembalikan ke tabungan umum") : t("Ambil dari tabungan umum")}</p>
              <p className="text-xs text-muted">{withdraw ? t("Matikan kalau uangnya dipakai.") : t("Tersedia {amount}", { amount: formatRupiah(general) })}</p>
            </div>
            <Switch on={move} onToggle={() => setMove((v) => !v)} label={withdraw ? t("Kembalikan ke tabungan umum") : t("Ambil dari tabungan umum")} />
          </div>
        )}

        {!move && (
          <div>
            <Field id={`${id}-note`} label={t("Catatan (opsional)")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={100} placeholder={t("Misalnya dari bonus")} />
          </div>
        )}

        {!withdraw && !move && free !== null && (
          <p className={`${fieldLabel} ${value > Math.max(0, free) ? "text-warning!" : ""}`}>
            {free > 0 ? t("Sisa uangmu bulan ini setelah tagihan: {amount}.", { amount: formatRupiah(free) }) : t("Uang bulan ini sudah habis untuk pengeluaran, tagihan, dan tabungan.")}
          </p>
        )}

        <SheetActions error={error}>
          <SaveButton disabled={!(value > 0) || tooMuch} pending={pending} saved={false}>
            {withdraw ? t("Simpan penarikan") : t("Simpan setoran")}
          </SaveButton>
        </SheetActions>
      </form>
    </Modal>
  );
}
