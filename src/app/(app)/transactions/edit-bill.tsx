"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { AmountField, digits, Field, SaveButton } from "@/components/form";
import { Modal, SheetActions, useSheet } from "@/components/modal";
import { attempt } from "@/lib/attempt";
import type { BillItem } from "@/lib/finance/installments";
import { useT } from "@/lib/i18n/provider";
import { editBill } from "./bill-saving-actions";

/** Menutupi satu baris tagihan, jadi barisnya bisa ditekan di mana saja untuk diubah. Tombol lain di baris itu harus `relative`. */
export function EditBill({ bill }: { bill: BillItem }) {
  const t = useT();
  const sheet = useSheet<true>();
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t("Ubah {title}", { title: bill.name })}
        onClick={() => sheet.open(true)}
        className="absolute inset-x-0 inset-y-1 -mx-2 rounded-2xl transition hover:bg-accent-soft/40 active:bg-accent-soft/60"
      />
      {sheet.value && <BillDialog key={sheet.key} bill={bill} onClosed={sheet.closed} />}
    </>
  );
}

function BillDialog({ bill, onClosed }: { bill: BillItem; onClosed: () => void }) {
  const t = useT();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(bill.name);
  const [amount, setAmount] = useState(String(bill.amount));
  const [dueDay, setDueDay] = useState(String(bill.dueDay));
  const [tenor, setTenor] = useState(String(bill.plan?.total ?? ""));
  const [paid, setPaid] = useState(String(bill.plan?.paidCount ?? ""));
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const day = Number(dueDay);
  const total = Number(tenor);
  const planOk = !bill.plan || (total >= 2 && total <= 120 && Number(paid) < total);
  const ready = name.trim() !== "" && Number(amount) > 0 && day >= 1 && day <= 31 && planOk;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || pending) return;
    const formData = new FormData(e.currentTarget);
    formData.set("id", bill.id);
    setError("");
    start(async () => {
      const result = await attempt(editBill(formData), t);
      if (result.error) return setError(result.error);
      dialog.current?.close();
    });
  }

  return (
    <Modal ref={dialog} title={bill.plan ? t("Ubah cicilan") : t("Ubah tagihan")} onClosed={onClosed}>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        <div>
          <Field id={`${id}-name`} label={t("Nama")} name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </div>
        <div>
          <AmountField id={`${id}-amount`} label={bill.plan ? t("Cicilan per bulan") : t("Nominal per bulan")} name="amount" value={amount} onChange={setAmount} />
        </div>
        <div>
          <Field
            id={`${id}-day`}
            label={t("Tanggal jatuh tempo tiap bulan")}
            name="dueDay"
            value={dueDay}
            onChange={(e) => setDueDay(digits(e.target.value, 2))}
            inputMode="numeric"
            placeholder={t("1 sampai 31")}
          />
        </div>
        {bill.plan && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Field id={`${id}-tenor`} label={t("Tenor (jumlah bulan)")} name="totalMonths" value={tenor} onChange={(e) => setTenor(digits(e.target.value, 3))} inputMode="numeric" />
            </div>
            <div>
              <Field id={`${id}-paid`} label={t("Sudah dibayar")} name="paidCount" value={paid} onChange={(e) => setPaid(digits(e.target.value, 3))} inputMode="numeric" suffix={t("kali")} />
            </div>
          </div>
        )}
        {!planOk && <p className="-mt-1 text-xs text-over">{total >= 2 && total <= 120 ? t("Cicilan yang sudah dibayar harus kurang dari tenor.") : t("Tenor harus 2 sampai 120 bulan.")}</p>}
        <SheetActions error={error}>
          <SaveButton disabled={!ready} pending={pending} saved={false}>
            {t("Simpan")}
          </SaveButton>
        </SheetActions>
      </form>
    </Modal>
  );
}
