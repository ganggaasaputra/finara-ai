"use client";

import Link from "@/components/link";
import { useActionState, useState } from "react";
import { useT } from "@/lib/i18n/provider";
import { quickAdd, type QuickAddState } from "./actions";

/** "Catat dengan kalimat". Kalimat tetap ada di kolom bila gagal, dan dikosongkan bila berhasil. */
export function QuickAdd({ maxLength }: { maxLength: number }) {
  const t = useT();
  const [text, setText] = useState("");
  const [state, action, pending] = useActionState<QuickAddState, FormData>(async (_previous, formData) => {
    const result: QuickAddState = await quickAdd(formData).catch(() => ({ error: t("Koneksi terputus. Coba lagi.") }));
    if (result.ok) setText("");
    return result;
  }, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <label id="catat" htmlFor="text" className="font-display text-lg font-bold">
        {t("Catat dengan kalimat")}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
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
        <button disabled={pending} className="btn btn-primary sm:w-32">
          {pending ? t("Membaca…") : t("Catat")}
        </button>
      </div>
      <div aria-live="polite">
        {!pending && state.error && <p className="rounded-xl bg-over-soft px-3.5 py-2.5 text-sm font-semibold text-over">{state.error}</p>}
        {!pending && state.ok && (
          <p className="rounded-xl bg-gain-soft px-3.5 py-2.5 text-sm font-semibold text-gain">
            {state.ok}{" "}
            {state.bills && (
              <Link href="/spending?tab=tagihan" className="underline underline-offset-2">
                {t("Lihat tagihan")}
              </Link>
            )}
          </p>
        )}
      </div>
      <p className="text-sm text-muted">
        {t("Boleh beberapa sekaligus, termasuk tagihan dan cicilan bulanan. Kategori dan tanggal diisi otomatis, dan bisa kamu hapus kalau meleset.")}
      </p>
    </form>
  );
}
