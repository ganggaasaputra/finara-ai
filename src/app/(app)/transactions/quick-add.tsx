"use client";

import Link from "@/components/link";
import { useActionState, useState } from "react";
import { Alert } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import type { QuickAddState } from "@/lib/finance/quick-add";
import { quickAdd } from "./actions";

/** "Catat dengan kalimat". Kalimat tetap ada di kolom bila gagal, dan dikosongkan bila berhasil. */
export function QuickAdd({ maxLength }: { maxLength: number }) {
  const t = useT();
  const [text, setText] = useState("");
  const [state, action, pending] = useActionState<QuickAddState, FormData>(async (_previous, formData) => {
    const result = await attempt(quickAdd(formData), t);
    if (result.ok) setText("");
    return result;
  }, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <label id="catat" htmlFor="text" className="font-display text-lg font-bold">
        {t("Catat dengan kalimat")}
      </label>
      <div className="flex flex-col gap-2 sm:max-md:flex-row lg:flex-row">
        <input
          id="text"
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          readOnly={pending}
          required
          minLength={2}
          maxLength={maxLength}
          autoComplete="off"
          placeholder={t("makan siang 25 ribu, bensin 30rb")}
          className="input"
        />
        <button disabled={pending} className="btn btn-primary sm:max-md:w-32 lg:w-32">
          {pending ? t("Membaca…") : t("Catat")}
        </button>
      </div>
      {!pending && state.error && <Alert tone="error">{state.error}</Alert>}
      {!pending && state.ok && (
        <Alert tone="success">
          {state.ok}{" "}
          {state.bills && (
            <Link href="/transactions?jenis=tagihan#riwayat" className="font-semibold underline underline-offset-2">
              {t("Lihat tagihan")}
            </Link>
          )}{" "}
          {state.sources && (
            <Link href="/sources" className="font-semibold underline underline-offset-2">
              {t("Tambah sumber dana")}
            </Link>
          )}
        </Alert>
      )}
      <p className="text-sm text-muted">
        {t("Boleh beberapa sekaligus, termasuk tagihan dan cicilan bulanan. Sebut juga sumber dananya, misalnya “pakai GoPay”. Kategori dan tanggal diisi otomatis, dan bisa kamu hapus kalau meleset.")}
      </p>
    </form>
  );
}
