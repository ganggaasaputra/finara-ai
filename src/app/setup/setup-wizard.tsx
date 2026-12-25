"use client";

import { BackStep } from "@/components/back";
import Link from "@/components/link";
import { startTransition, useActionState, useState } from "react";
import { Alert, CheckIcon, ChevronIcon } from "@/components/ui";
import { COUNTRIES, COUNTRY_CODES, Flag } from "@/components/countries";
import { DatePicker } from "@/components/date-picker";
import { attempt } from "@/lib/attempt";
import { saveProfile, type SetupState } from "./actions";
import { useT } from "@/lib/i18n/provider";
import { tr } from "@/lib/i18n/translate";
import type { ProfileValues } from "@/lib/profile";

const STEPS = [tr("Data diri"), tr("Alamat rumah"), tr("Negara tempat tinggal")];

/** Pengaturan awal setelah mendaftar, tiga langkah. Mengubahnya nanti lewat Profil > Data diri. */
export function SetupWizard({ initial }: { initial: ProfileValues }) {
  const t = useT();
  const [state, action, pending] = useActionState<SetupState, FormData>((previous, data) => attempt(saveProfile(previous, data), t), {});
  const [values, setValues] = useState(initial);
  const [step, setStep] = useState(0);
  // Arah masuk langkah baru; kosong saat halaman baru dibuka, jadi tidak ada animasi.
  const [from, setFrom] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const last = step === STEPS.length - 1;

  function goTo(next: number) {
    setFrom(next < step ? "-32px" : "32px");
    setStep(next);
  }

  const set = (key: keyof ProfileValues) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues({ ...values, [key]: e.target.value });

  // Tombol lanjut aktif setelah semua kolom di langkah ini terisi.
  const ready = [
    [values.fullName, values.username, values.birthDate],
    [values.addressLine, values.city, values.postcode],
    [values.country],
  ][step].every((v) => v.trim() !== "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    if (!last) return goTo(step + 1);
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    startTransition(() => action(data));
  }

  const field = (key: keyof ProfileValues, text: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={key} className="text-sm font-medium">
        {text}
      </label>
      <input id={key} value={values[key]} onChange={set(key)} className="input" {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-1 flex-col sm:flex-none">
      <div className="flex items-center justify-between">
        {step > 0 ? (
          <BackStep onClick={() => goTo(step - 1)} />
        ) : (
          <span className="h-10" />
        )}
        <Link href="/dashboard" className="-m-2 rounded-full p-2 text-sm font-medium text-muted hover:text-ink">
          {t("Lewati")}
        </Link>
      </div>
      <div className="mt-2 h-1 rounded-full bg-line" role="progressbar" aria-label={t("Langkah")} aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
        <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      {/* key mengulang animasi masuk tiap ganti langkah. Tinggi minimalnya menjaga tombol tidak naik turun. */}
      <div
        key={step}
        className={`mt-6 flex flex-col gap-4 sm:min-h-[23rem] ${from && "step-in"}`}
        style={{ "--from": from } as React.CSSProperties}
      >
        <div className="mb-2">
          <h1 className="font-display text-2xl font-semibold lg:text-3xl">{t(STEPS[step])}</h1>
          <p className="mt-1.5 text-sm text-muted">{t("Data ini tersimpan di akunmu dan bisa diubah kapan saja.")}</p>
        </div>
        {state.error && <Alert tone="error">{state.error}</Alert>}

        {step === 0 && (
          <>
            {field("fullName", t("Nama lengkap"), { autoComplete: "name", maxLength: 60 })}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-sm font-medium">
                {t("Username")}
              </label>
              <div className="field">
                <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-accent">
                  @
                </span>
                <input
                  id="username"
                  value={values.username}
                  onChange={set("username")}
                  autoComplete="username"
                  autoCapitalize="none"
                  maxLength={20}
                  placeholder="username"
                  className="input"
                  style={{ paddingLeft: "2.5rem" }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="birthDate" className="text-sm font-medium">
                {t("Tanggal lahir")}
              </label>
              <DatePicker value={values.birthDate} onChange={(birthDate) => setValues({ ...values, birthDate })} />
            </div>
          </>
        )}

        {step === 1 && (
          <>
            {field("addressLine", t("Alamat"), { autoComplete: "street-address", maxLength: 200 })}
            {field("city", t("Kota"), { autoComplete: "address-level2", maxLength: 80 })}
            {field("postcode", t("Kode pos"), { autoComplete: "postal-code", inputMode: "numeric", maxLength: 10 })}
          </>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-1.5">
            <span id="country-label" className="text-sm font-medium">
              {t("Negara")}
            </span>
            <button
              type="button"
              aria-labelledby="country-label country-value"
              aria-expanded={listOpen}
              onClick={() => setListOpen(!listOpen)}
              className="input flex items-center gap-3"
            >
              <Flag code={values.country} />
              <span id="country-value">{t(COUNTRIES[values.country])}</span>
              <ChevronIcon width={18} height={18} className={`ml-auto ${listOpen ? "-rotate-90" : "rotate-90"}`} />
            </button>
            {listOpen && (
              <ul className="card overflow-hidden py-1">
                {COUNTRY_CODES.map((code) => (
                  <li key={code}>
                    <button
                      type="button"
                      aria-pressed={values.country === code}
                      onClick={() => {
                        setValues({ ...values, country: code });
                        setListOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-accent-soft"
                    >
                      <Flag code={code} />
                      {t(COUNTRIES[code])}
                      {values.country === code && <CheckIcon width={18} height={18} className="ml-auto text-accent dark:text-ink" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <button disabled={!ready || pending} className="btn btn-primary mt-auto w-full sm:mt-8">
        {pending ? t("Menyimpan…") : last ? t("Simpan") : t("Lanjut")}
      </button>
    </form>
  );
}
