"use client";

import Link from "@/components/link";
import { useState, useTransition } from "react";
import { Alert, CheckIcon, ChevronIcon, SearchIcon, UserIcon, WalletIcon } from "@/components/ui";
import { formatRupiah } from "@/lib/dates";
import { recordPayment } from "./actions";
import { INTL_TAG } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";

export type Recent = { name: string; amount: number };
export type PayCard = { id: string; label: string };
export type PayCategory = { id: string; name: string };

type Step = "recipient" | "amount" | "purpose" | "confirm" | "done";

const PURPOSES = [
  { id: "pribadi", title: tr("Pribadi"), text: tr("Untuk teman atau keluarga."), category: tr("Lainnya"), tone: "bg-accent-soft text-accent" },
  { id: "bisnis", title: tr("Bisnis"), text: tr("Untuk urusan usaha atau pekerja."), category: tr("Lainnya"), tone: "bg-[#fdf3cc] text-[#c77700] dark:bg-[#40350f] dark:text-[#fdd835]" },
  { id: "tagihan", title: tr("Tagihan"), text: tr("Listrik, air, internet, dan sejenisnya."), category: tr("Tagihan"), tone: "bg-[#fdebd9] text-[#c75b00] dark:bg-[#40280f] dark:text-[#fb8a00]" },
];

const Initial = ({ name, large }: { name: string; large?: boolean }) => (
  <span
    aria-hidden="true"
    className={`grid shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent ${large ? "h-20 w-20 text-2xl" : "h-10 w-10 text-sm"}`}
  >
    {name.charAt(0).toUpperCase()}
  </span>
);

export function PayFlow({ recents, cards, categories }: { recents: Recent[]; cards: PayCard[]; categories: PayCategory[] }) {
  const t = useT();
  const locale = useLocale();
  const [step, setStep] = useState<Step>("recipient");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState(""); // hanya angka
  const [categoryId, setCategoryId] = useState("");
  const [cardId, setCardId] = useState("");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<{ reference: string; at: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const recipient = name.trim();
  const value = Number(amount);
  const matches = recents.filter((r) => r.name.toLowerCase().includes(recipient.toLowerCase()));

  function choosePurpose(category: string) {
    const found = categories.find((c) => c.name === category) ?? categories[0];
    setCategoryId(found?.id ?? "");
    setError("");
    setStep("confirm");
  }

  function save() {
    startTransition(async () => {
      const result = await recordPayment({ recipient, amount: value, categoryId, cardId: cardId || null });
      if (!result.ok) return setError(result.error);
      setReceipt(result);
      setStep("done");
    });
  }

  function reset() {
    setName("");
    setAmount("");
    setCardId("");
    setError("");
    setReceipt(null);
    setStep("recipient");
  }

  const previous: Record<Step, Step> = { recipient: "recipient", amount: "recipient", purpose: "amount", confirm: "purpose", done: "done" };
  const backClass = "-ml-2 grid h-10 w-10 place-items-center rounded-full";
  const chevron = <ChevronIcon width={22} height={22} className="rotate-180" />;
  const heading = (title: string, text: string) => (
    <div className="mt-2">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
  const person = (
    <div className="flex flex-col items-center gap-1 text-center">
      <Initial name={recipient || "?"} large />
      <p className="mt-2 max-w-full break-words font-medium">{recipient}</p>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="h-10">
        {step === "recipient" ? (
          <Link href="/dashboard" aria-label={t("Kembali")} className={backClass}>
            {chevron}
          </Link>
        ) : (
          step !== "done" && (
            <button type="button" aria-label={t("Kembali")} onClick={() => setStep(previous[step])} className={backClass}>
              {chevron}
            </button>
          )
        )}
      </div>

      {step === "recipient" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (recipient.length >= 2) setStep("amount");
          }}
          className="flex flex-1 flex-col gap-5"
        >
          {heading(t("Pilih penerima"), t("Catat siapa yang kamu bayar. Tidak ada uang yang dikirim."))}
          <div className="card flex flex-col gap-3 p-4">
            <div className="field">
              <SearchIcon width={20} height={20} />
              <input
                aria-label={t("Nama penerima")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                autoComplete="off"
                placeholder={t("Nama orang atau tempat")}
                className="input"
                style={{ borderRadius: 999 }}
              />
            </div>
            {matches.length > 0 && (
              <>
                <p className="text-sm font-medium">{t("Terakhir dibayar")}</p>
                <ul className="divide-y divide-line">
                  {matches.map((r) => (
                    <li key={r.name}>
                      <button
                        type="button"
                        onClick={() => {
                          setName(r.name);
                          setStep("amount");
                        }}
                        className="flex w-full items-center gap-3 py-3 text-left"
                      >
                        <Initial name={r.name} />
                        <span className="min-w-0 truncate text-sm font-medium">{r.name}</span>
                        <span className="ml-auto shrink-0 text-sm text-over">-{formatRupiah(r.amount)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <button disabled={recipient.length < 2} className="btn btn-primary mt-auto">
            {t("Lanjut")}
          </button>
        </form>
      )}

      {step === "amount" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (value > 0) setStep("purpose");
          }}
          className="flex flex-col gap-5"
        >
          {heading(t("Masukkan nominal"), t("Berapa yang kamu bayarkan?"))}
          <div className="card flex flex-col gap-5 p-5">
            {person}
            <label className="flex items-baseline justify-center gap-2 border-b-2 border-line pb-2 focus-within:border-accent">
              <span className="text-lg text-muted">Rp</span>
              <input
                aria-label={t("Nominal dalam rupiah")}
                value={amount ? value.toLocaleString("id-ID") : ""}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9))}
                inputMode="numeric"
                autoFocus
                placeholder="0"
                className="bare-input w-full min-w-0 max-w-52 bg-transparent text-center text-3xl font-semibold"
              />
            </label>
            <button disabled={!(value > 0)} className="btn btn-primary">
              {t("Lanjut")}
            </button>
          </div>
        </form>
      )}

      {step === "purpose" && (
        <>
          {heading(t("Pilih tujuan"), t("Dipakai untuk menentukan kategori pengeluaran."))}
          <ul className="flex flex-col gap-3">
            {PURPOSES.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => choosePurpose(p.category)} className="card flex w-full items-center gap-3 p-4 text-left">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${p.tone}`}>
                    {p.id === "pribadi" ? <UserIcon width={20} height={20} /> : <WalletIcon width={20} height={20} />}
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{t(p.title)}</span>
                    <span className="block text-xs text-muted">{t(p.text)}</span>
                  </span>
                  <ChevronIcon width={16} height={16} className="ml-auto text-muted" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === "confirm" && (
        <div className="flex flex-col gap-5">
          {heading(t("Periksa dulu"), t("Pastikan datanya benar sebelum dicatat."))}
          {error && <Alert tone="error">{error}</Alert>}
          <div className="card p-5">{person}</div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{t("Kategori")}</span>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.name)}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium">{t("Dibayar dengan")}</legend>
            {[{ id: "", label: t("Tunai atau lainnya") }, ...cards].map((c) => (
              <label key={c.id} className="card flex cursor-pointer items-center gap-3 p-4 text-sm">
                <WalletIcon width={20} height={20} className="text-muted" />
                {c.label}
                <input type="radio" name="card" checked={cardId === c.id} onChange={() => setCardId(c.id)} className="ml-auto h-5 w-5" />
              </label>
            ))}
          </fieldset>

          <button type="button" onClick={save} disabled={pending || !categoryId} className="btn btn-primary">
            {pending ? t("Menyimpan…") : t("Catat {amount}", { amount: formatRupiah(value) })}
          </button>
        </div>
      )}

      {step === "done" && receipt && (
        <div className="flex flex-1 flex-col gap-5">
          <p role="status" className="alert alert-success">
            <CheckIcon width={18} height={18} />
            <span>
              {t("Pembayaran tercatat, {time}", {
                time: new Intl.DateTimeFormat(INTL_TAG[locale], { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(receipt.at)),
              })}
            </span>
          </p>
          <div className="card flex flex-col items-center gap-2 p-5">
            {person}
            <p className="font-display text-2xl font-semibold">{formatRupiah(value)}</p>
            <p className="text-xs text-muted">{t("ID catatan: {reference}", { reference: receipt.reference })}</p>
          </div>
          <div className="mt-auto flex flex-col gap-3">
            <Link href="/dashboard" className="btn btn-primary">
              {t("Kembali ke Beranda")}
            </Link>
            <button type="button" onClick={reset} className="btn btn-quiet">
              {t("Catat pembayaran lain")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
