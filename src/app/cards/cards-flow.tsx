"use client";

import Link from "@/components/link";
import { useState, useTransition } from "react";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Alert, ChevronIcon, MailIcon, TrashIcon } from "@/components/ui";
import {
  BRAND_LABEL,
  cardBrand,
  digitsOnly,
  formatExpiry,
  formatNumber,
  validExpiry,
  validNumber,
  type Brand,
} from "@/lib/card";
import { addCard, deleteCard } from "./actions";
import { useT } from "@/lib/i18n/provider";

export type SavedCard = { id: string; holderName: string; brand: Brand; last4: string };

// Yang disimpan selama layar kode hanya bagian yang boleh disimpan.
type Draft = { holderName: string; brand: Brand; last4: string; email: string };

type View = "home" | "form" | "code";

function BrandMark({ brand }: { brand: Brand }) {
  return (
    <svg viewBox="0 0 32 20" width="28" height="18" aria-hidden="true" className="shrink-0">
      {brand === "mastercard" ? (
        <>
          <circle cx="12" cy="10" r="8" fill="#eb001b" />
          <circle cx="20" cy="10" r="8" fill="#f79e1b" fillOpacity="0.9" />
        </>
      ) : brand === "visa" ? (
        <>
          <rect width="32" height="20" rx="3" fill="#1a1f71" />
          <text x="16" y="14" textAnchor="middle" fontSize="10" fontWeight="700" fontStyle="italic" fill="#fff">
            VISA
          </text>
        </>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="2" y="2" width="28" height="16" rx="3" />
          <path d="M2 7h28" />
        </g>
      )}
    </svg>
  );
}

function CardArt() {
  return (
    <svg
      viewBox="0 0 280 220"
      className="h-auto w-full max-w-64"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="40" y="64" width="112" height="74" rx="9" transform="rotate(-18 96 101)" fill="var(--paper)" />
      <rect x="62" y="84" width="112" height="74" rx="9" fill="var(--paper)" />
      <rect x="74" y="98" width="20" height="15" rx="3" fill="var(--accent)" stroke="none" />
      <path d="M74 130h70M74 143h38" />
      <rect x="170" y="34" width="68" height="134" rx="13" fill="var(--paper)" />
      <path d="M192 46h24M184 74h40v28h-40zM184 84h40" />
      <circle cx="222" cy="74" r="9" fill="var(--accent)" stroke="none" />
      <path d="M62 150c-14 8-24 20-28 34M238 132c12 12 14 30 6 46" />
      <path d="M58 206c48 8 122 8 168-2" stroke="var(--accent)" strokeWidth="4" />
      <path d="M250 52l8-6M254 66h10M44 50l-6-8" stroke="var(--secondary)" strokeWidth="4" />
    </svg>
  );
}

const EMPTY = { holderName: "", number: "", expiry: "", cvc: "" };

const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");

export function CardsFlow({ cards, email }: { cards: SavedCard[]; email: string }) {
  const t = useT();
  const [view, setView] = useState<View>("home");
  const [form, setForm] = useState({ ...EMPTY, email });
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sentCode, setSentCode] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);
  const [pending, startTransition] = useTransition();

  const ready = Object.values(form).every((v) => v.trim() !== "");

  function openForm() {
    setForm({ ...EMPTY, email });
    setError("");
    setAdded(false);
    setView("form");
  }

  function goBack() {
    setError("");
    setView(view === "code" ? "form" : "home");
  }

  function submitForm(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const problem =
      form.holderName.trim().length < 2
        ? t("Nama pemegang kartu minimal 2 karakter.")
        : !/^\S+@\S+\.\S+$/.test(form.email)
          ? t("Format email tidak valid.")
          : !validNumber(form.number)
            ? t("Nomor kartu tidak valid. Periksa lagi angkanya.")
            : !validExpiry(form.expiry)
              ? t("Masa berlaku tidak valid atau sudah lewat (format BB/TT).")
              : !/^\d{3,4}$/.test(form.cvc)
                ? t("CVC berisi 3 atau 4 angka.")
                : "";
    if (problem) return setError(problem);

    setDraft({
      holderName: form.holderName.trim(),
      brand: cardBrand(form.number),
      last4: digitsOnly(form.number).slice(-4),
      email: form.email,
    });
    // Nomor lengkap dan CVC langsung dibuang dari memori halaman.
    setForm({ ...EMPTY, email });
    setSentCode(newCode());
    setCode("");
    setError("");
    setView("code");
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!draft || code.length < 6) return;
    if (code !== sentCode) return setError(t("Kode salah. Periksa lagi atau kirim ulang."));
    startTransition(async () => {
      const { holderName, brand, last4 } = draft;
      const result = await addCard({ holderName, brand, last4 });
      if (result.error) return setError(result.error);
      setError("");
      setAdded(true);
      setView("home");
    });
  }

  function remove(card: SavedCard) {
    setAdded(false);
    startTransition(async () => {
      setError((await deleteCard(card.id)).error ?? "");
    });
  }

  const input = (key: keyof typeof form, format: (v: string) => string = (v) => v) => ({
    id: key,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: format(e.target.value) }),
  });

  const backClass = "-ml-2 grid h-10 w-10 place-items-center rounded-full";
  const chevron = <ChevronIcon width={22} height={22} className="rotate-180" />;

  return (
    <div className="flex flex-1 flex-col">
      {view === "home" ? (
        <Link href="/dashboard" aria-label={t("Kembali")} className={backClass}>
          {chevron}
        </Link>
      ) : (
        <button type="button" aria-label={t("Kembali")} onClick={goBack} className={backClass}>
          {chevron}
        </button>
      )}

      {view === "home" && cards.length === 0 && (
        <div className="flex flex-1 flex-col items-center text-center">
          <div className="mt-8">
            <CardArt />
          </div>
          <h1 className="mt-6 font-display text-2xl font-semibold">{t("Tambahkan kartumu")}</h1>
          <p className="mt-2 text-sm text-muted">{t("Simpan kartu yang kamu pakai supaya keuanganmu lebih rapi.")}</p>
          <button type="button" onClick={openForm} className="btn btn-primary mt-auto w-full">
            {t("+ Tambah kartu")}
          </button>
        </div>
      )}

      {view === "home" && cards.length > 0 && (
        <div className="flex flex-1 flex-col gap-4">
          {added && <Alert tone="success">{t("Kartu berhasil ditambahkan.")}</Alert>}
          {error && <Alert tone="error">{error}</Alert>}
          <div>
            <h1 className="font-display text-2xl font-semibold">{t("Daftar kartu")}</h1>
            <p className="mt-1 text-sm text-muted">{t("Hanya 4 angka terakhir yang disimpan.")}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {cards.map((card) => (
              <li key={card.id} className="card flex items-center gap-3 p-3 pl-4">
                <BrandMark brand={card.brand} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{card.holderName}</p>
                  <p className="text-sm text-muted">
                    {BRAND_LABEL[card.brand]} •••• {card.last4}
                  </p>
                </div>
                <ConfirmDelete
                  onConfirm={() => remove(card)}
                  disabled={pending}
                  label={t("Hapus kartu berakhiran {last4}", { last4: card.last4 })}
                  title={t("Hapus kartu?")}
                  description={t("{brand} berakhiran {last4} dihapus dari daftar kartumu.", { brand: BRAND_LABEL[card.brand], last4: card.last4 })}
                  className="alert-error ml-auto grid h-11 w-11 shrink-0 place-items-center rounded-lg disabled:opacity-50"
                >
                  <TrashIcon width={18} height={18} />
                </ConfirmDelete>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-3">
            <button type="button" onClick={openForm} className="btn btn-primary">
              {t("+ Tambah kartu lain")}
            </button>
            <Link href="/dashboard" className="btn btn-quiet">
              {t("Lanjut")}
            </Link>
          </div>
        </div>
      )}

      {view === "form" && (
        // Kolom kartu sengaja tanpa atribut name, jadi tidak bisa terkirim sebagai form biasa.
        <form onSubmit={submitForm} noValidate autoComplete="off" className="flex flex-1 flex-col gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold">{t("Tambah kartu")}</h1>
            <p className="mt-1 text-sm text-muted">
              {t("Untuk mencoba, pakai nomor uji 4242 4242 4242 4242. Jangan isi kartu asli.")}
            </p>
          </div>
          {error && <Alert tone="error">{error}</Alert>}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="holderName" className="text-sm font-medium">
              {t("Nama pemegang kartu")}
            </label>
            <input {...input("holderName")} maxLength={60} placeholder={t("Nama lengkap")} className="input" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              {t("Email")}
            </label>
            <div className="field">
              <MailIcon width={20} height={20} />
              <input {...input("email")} type="email" className="input" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="number" className="text-sm font-medium">
              {t("Nomor kartu")}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center">
                <BrandMark brand={cardBrand(form.number)} />
              </span>
              <input
                {...input("number", formatNumber)}
                inputMode="numeric"
                placeholder="4242 4242 4242 4242"
                className="input"
                style={{ paddingLeft: "3.25rem" }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="expiry" className="text-sm font-medium">
                {t("Berlaku (BB/TT)")}
              </label>
              <input {...input("expiry", formatExpiry)} inputMode="numeric" placeholder="12/30" className="input" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="cvc" className="text-sm font-medium">
                {t("CVC")}
              </label>
              <input
                {...input("cvc", (v) => digitsOnly(v).slice(0, 4))}
                type="password"
                autoComplete="off"
                inputMode="numeric"
                placeholder="123"
                className="input"
              />
            </div>
          </div>
          <button disabled={!ready} className="btn btn-primary mt-2">
            {t("Verifikasi")}
          </button>
        </form>
      )}

      {view === "code" && draft && (
        <form onSubmit={verify} noValidate className="flex flex-1 flex-col">
          <h1 className="font-display text-2xl font-semibold">{t("Verifikasi kartumu")}</h1>
          <p className="mt-1 text-sm text-muted">{t("Masukkan 6 angka untuk kartu berakhiran {last4}.", { last4: draft.last4 })}</p>
          <p className="alert alert-info mt-4">
            <span>
              {t("Simulasi: tidak ada email yang dikirim ke {email}. Kodemu", { email: draft.email })}{" "}
              <strong className="tracking-widest">{sentCode}</strong>
            </span>
          </p>
          {error && (
            <div className="mt-3">
              <Alert tone="error">{error}</Alert>
            </div>
          )}

          <label className="relative mt-8 grid grid-cols-6 gap-2">
            <span className="sr-only">{t("Kode 6 angka")}</span>
            {Array.from({ length: 6 }, (_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={`h-12 border-b-2 text-center text-2xl ${i === code.length ? "border-accent" : "border-line"}`}
              >
                {code[i]}
              </span>
            ))}
            <input
              value={code}
              onChange={(e) => {
                setError("");
                setCode(digitsOnly(e.target.value).slice(0, 6));
              }}
              inputMode="numeric"
              autoFocus
              className="absolute inset-0 w-full cursor-text opacity-0"
            />
          </label>

          <p className="mt-6 text-center text-sm text-muted">
            {t("Tidak dapat kode?")}{" "}
            <button
              type="button"
              onClick={() => {
                setSentCode(newCode());
                setCode("");
                setError("");
              }}
              className="font-medium text-accent"
            >
              {t("Kirim ulang")}
            </button>
          </p>

          <button disabled={code.length < 6 || pending} className="btn btn-primary mt-auto">
            {pending ? t("Menyimpan…") : t("Verifikasi")}
          </button>
        </form>
      )}
    </div>
  );
}
