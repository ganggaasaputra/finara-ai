"use client";

import Link from "@/components/link";
import { useActionState, useState, type KeyboardEvent } from "react";
import { Alert, BoltIcon, CardIcon, TagIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import type { QuickAddState } from "@/lib/finance/quick-add";
import { quickAdd } from "./actions";

/** "Catat transaksi pakai AI". Tulisannya tetap ada di kolom bila gagal, dan dikosongkan bila berhasil. */
export function QuickAdd({ maxLength, maxItems }: { maxLength: number; maxItems: number }) {
  const t = useT();
  const [text, setText] = useState("");
  const [state, action, pending] = useActionState<QuickAddState, FormData>(async (_previous, formData) => {
    const result = await attempt(quickAdd(formData), t);
    if (result.ok) setText("");
    return result;
  }, {});

  // Di laptop Enter langsung mencatat dan Shift+Enter membuat baris baru. Di HP Enter selalu baris baru.
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia("(pointer: fine)").matches) return;
    e.preventDefault();
    if (!pending) e.currentTarget.form?.requestSubmit();
  }

  const tips = [
    { Icon: BoltIcon, text: t("Catat maksimal {max} transaksi sekaligus", { max: maxItems }) },
    { Icon: CardIcon, text: t("Sertakan metode pembayaran (bank atau e-wallet)") },
    { Icon: TagIcon, text: t("Otomatis tersimpan rapi sesuai kategori") },
  ];

  return (
    <form action={action} className="flex flex-col gap-3">
      <label id="catat" htmlFor="text" className="font-display text-lg font-bold">
        {t("Catat transaksi pakai AI")}
      </label>
      <div className="composer">
        <textarea
          id="text"
          name="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          readOnly={pending}
          required
          minLength={2}
          maxLength={maxLength}
          rows={2}
          autoComplete="off"
          placeholder={t("Ketik transaksi kamu")}
          aria-describedby="catat-info"
        />
        <div className="flex items-center justify-end gap-3 p-2">
          {text.length > maxLength * 0.8 && (
            <span className="text-xs tabular-nums text-muted">
              {text.length}/{maxLength}
            </span>
          )}
          <button disabled={pending} className="btn btn-primary min-w-28">
            {pending ? t("Membaca…") : t("Catat")}
          </button>
        </div>
      </div>
      {!pending && state.error && <Alert tone="error">{state.error}</Alert>}
      {!pending && state.ok && (
        <Alert tone="success">
          <span className="whitespace-pre-line">{state.ok}</span>{" "}
          {state.bills && (
            <Link href="/transactions?jenis=tagihan#riwayat" className="font-semibold underline underline-offset-2">
              {t("Lihat tagihan")}
            </Link>
          )}{" "}
          {state.sources && (
            <Link href="/sources" className="font-semibold underline underline-offset-2">
              {t("Tambah sumber dana")}
            </Link>
          )}{" "}
          {state.savings && (
            <Link href="/goals" className="font-semibold underline underline-offset-2">
              {t("Lihat target")}
            </Link>
          )}
        </Alert>
      )}
      <ul id="catat-info" className="flex flex-col gap-2 text-sm text-muted">
        {tips.map(({ Icon, text }) => (
          <li key={text} className="flex items-start gap-2.5">
            <Icon width={18} height={18} className="mt-px shrink-0 text-accent" />
            {text}
          </li>
        ))}
      </ul>
    </form>
  );
}
