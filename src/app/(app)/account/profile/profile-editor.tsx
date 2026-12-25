"use client";

import { useEffect, useRef, useState, useTransition, type ComponentType, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { COUNTRIES, COUNTRY_CODES, Flag, type CountryCode } from "@/components/countries";
import { DatePicker, dateLabel } from "@/components/date-picker";
import { SaveButton } from "@/components/form";
import { TimedAlert } from "@/components/timed-alert";
import { Alert, ChevronIcon, PlaceIcon, UserIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { useT } from "@/lib/i18n/provider";
import type { ProfileErrors, ProfileValues } from "@/lib/profile";
import { Avatar } from "../avatar";

type Part = "identity" | "address";
const IDENTITY: string[] = ["fullName", "username", "birthDate"] satisfies (keyof ProfileValues)[];
type Props = {
  email: string;
  image: string | null;
  /** false = belum pernah diisi: tampil ajakan melengkapi, bukan daftar kosong. */
  filled: boolean;
  initial: ProfileValues;
  save: (values: ProfileValues) => Promise<{ errors?: ProfileErrors; error?: string }>;
};

/** Data diri: kartu identitas, lalu dua bagian yang tampil sebagai ringkasan dan membuka formulir saat diubah. */
export function ProfileEditor({ email, image, filled, initial, save }: Props) {
  const t = useT();
  const form = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState<Part | "all" | null>(null);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Part | null>(null);
  const [pending, start] = useTransition();

  const shown = editing ? values : initial;
  const changed = (Object.keys(initial) as (keyof ProfileValues)[]).some((key) => values[key] !== initial[key]);
  const isOpen = (part: Part) => editing === part || editing === "all";

  // Ke mana fokus dipindah setelah tampilan berganti: judul bagian yang dibuka atau ditutup (tombol yang ditekan ikut
  // hilang), atau kolom pertama yang salah.
  const focusNext = useRef<Part | "error" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "error") form.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-invalid]")?.focus();
    else if (target) {
      const title = document.getElementById(`judul-${target}`);
      title?.focus({ preventScroll: true });
      // Setelah ditutup isinya memendek, jadi di HP kecil kartunya bisa tergeser keluar layar.
      if (!editing) title?.closest("section")?.scrollIntoView({ block: "nearest" });
    }
  }, [editing, errors]);

  function open(part: Part | "all") {
    setValues(initial);
    setErrors({});
    setError("");
    setSaved(null);
    setEditing(part);
    focusNext.current = part === "all" ? "identity" : part;
  }

  function close(done = false) {
    const part = editing === "address" ? "address" : "identity";
    setEditing(null);
    if (done) setSaved(part);
    focusNext.current = part;
  }

  function set<K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) {
    setValues((now) => ({ ...now, [key]: value }));
    setErrors((now) => ({ ...now, [key]: undefined }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!changed || pending) return;
    setError("");
    start(async () => {
      const result = await attempt(save(values), t);
      start(() => {
        if (result.errors) {
          setErrors(result.errors);
          // Yang salah ada di bagian yang sedang tertutup: buka keduanya, supaya pesannya terlihat.
          if (Object.keys(result.errors).some((key) => !isOpen(IDENTITY.includes(key) ? "identity" : "address"))) setEditing("all");
          focusNext.current = "error";
        } else if (result.error) setError(result.error);
        else close(true);
      });
    });
  }

  const errorId = (key: keyof ProfileValues) => (errors[key] ? `salah-${key}` : undefined);
  const field = (key: keyof ProfileValues, label: string, control: ReactNode, className = "") => (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={key} className="text-sm font-medium">
        {label}
      </label>
      {control}
      {errors[key] && (
        <p id={errorId(key)} role="alert" className="text-xs font-medium text-over">
          {errors[key]}
        </p>
      )}
    </div>
  );
  const text = (key: Exclude<keyof ProfileValues, "country">, props: InputHTMLAttributes<HTMLInputElement>) => (
    <input id={key} value={values[key]} onChange={(e) => set(key, e.target.value)} aria-invalid={errors[key] ? true : undefined} aria-describedby={errorId(key)} className="input" {...props} />
  );

  const buttons = (
    <div className="mt-6 flex flex-col gap-3">
      {error && <Alert tone="error">{error}</Alert>}
      <div className="grid grid-cols-2 gap-3 sm:ml-auto sm:w-80">
        <button type="button" onClick={() => close()} disabled={pending} className="btn btn-quiet">
          {t("Batal")}
        </button>
        <SaveButton disabled={!changed} pending={pending} saved={false}>
          {t("Simpan")}
        </SaveButton>
      </div>
    </div>
  );
  const savedNote = (part: Part) =>
    saved === part && (
      <TimedAlert tone="success" onHide={() => setSaved(null)}>
        {t("Data diri tersimpan")}
      </TimedAlert>
    );
  const editButton = (part: Part, label: string) =>
    !editing && (
      <button
        type="button"
        onClick={() => open(part)}
        aria-label={label}
        className="-mr-2 min-h-9 shrink-0 rounded-full px-3 text-sm font-semibold text-accent transition hover:bg-accent-soft active:scale-95"
      >
        {t("Ubah")}
      </button>
    );

  return (
    <div className="flex flex-col gap-4 md:grid md:grid-cols-[17rem_minmax(0,1fr)] md:items-start md:gap-6">
      {/* Ikut berubah selagi nama dan username diketik. */}
      <section aria-label={t("Kartu identitas")} className="flex items-center gap-5 glass-rim rounded-3xl bg-hero p-5 text-hero-ink md:sticky md:top-24 md:flex-col md:gap-4 md:px-6 md:py-8 md:text-center">
        <Avatar image={image} initial={(shown.fullName || "?").charAt(0).toUpperCase()} onHero />
        <div className="min-w-0 md:w-full">
          <p className="line-clamp-2 wrap-anywhere font-display text-lg font-semibold">{shown.fullName || t("Nama lengkap")}</p>
          <p className="truncate text-sm text-hero-sub">{shown.username ? `@${shown.username.toLowerCase()}` : t("Username belum diisi")}</p>
          <p className="mt-2 break-all text-xs text-hero-sub">{email}</p>
        </div>
      </section>

      <form ref={form} onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-4 md:gap-6">
        {!filled && !editing ? (
          <section className="card flex flex-col items-center px-6 py-8 text-center">
            <span aria-hidden="true" className="grid h-14 w-14 place-items-center rounded-full bg-accent-soft text-accent">
              <UserIcon width={26} height={26} />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">{t("Data dirimu belum lengkap")}</h2>
            <p className="mt-1.5 max-w-xs text-balance text-sm text-muted">{t("Isi username, tanggal lahir, dan alamatmu. Semuanya bisa diubah kapan saja.")}</p>
            <button type="button" onClick={() => open("all")} className="btn btn-primary mt-6 w-full sm:w-auto sm:px-8">
              {t("Lengkapi sekarang")}
            </button>
          </section>
        ) : (
          <>
            <PartCard part="identity" title={t("Identitas")} Icon={UserIcon} action={editButton("identity", t("Ubah identitas"))} note={savedNote("identity")}>
              {isOpen("identity") ? (
                <div className="rise">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {field("fullName", t("Nama lengkap"), text("fullName", { autoComplete: "name", maxLength: 60 }), "sm:col-span-2")}
                    {field(
                      "username",
                      t("Username"),
                      <div className="field">
                        <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-accent">
                          @
                        </span>
                        {text("username", { autoComplete: "username", autoCapitalize: "none", spellCheck: false, maxLength: 20, placeholder: "username", style: { paddingLeft: "2.5rem" } })}
                      </div>,
                    )}
                    {field("birthDate", t("Tanggal lahir"), <DatePicker value={values.birthDate} onChange={(value) => set("birthDate", value)} errorId={errorId("birthDate")} />)}
                  </div>
                  {editing === "identity" && buttons}
                </div>
              ) : (
                <Rows
                  rows={[
                    [t("Nama lengkap"), initial.fullName],
                    [t("Username"), `@${initial.username}`],
                    [t("Tanggal lahir"), initial.birthDate && dateLabel(initial.birthDate, t)],
                  ]}
                />
              )}
            </PartCard>

            <PartCard part="address" title={t("Alamat rumah")} Icon={PlaceIcon} action={editButton("address", t("Ubah alamat"))} note={savedNote("address")}>
              {isOpen("address") ? (
                <div className="rise">
                  <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-4 sm:grid-cols-2">
                    {field("addressLine", t("Alamat"), text("addressLine", { autoComplete: "street-address", maxLength: 200 }), "col-span-2")}
                    {field("city", t("Kota"), text("city", { autoComplete: "address-level2", maxLength: 80 }))}
                    {field("postcode", t("Kode pos"), text("postcode", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 10 }))}
                    {field(
                      "country",
                      t("Negara"),
                      <div className="field">
                        <Flag code={values.country} />
                        <select
                          id="country"
                          value={values.country}
                          onChange={(e) => set("country", e.target.value as CountryCode)}
                          autoComplete="country"
                          aria-invalid={errors.country ? true : undefined}
                          aria-describedby={errorId("country")}
                          className="input cursor-pointer appearance-none"
                          style={{ paddingLeft: "3.25rem" }}
                        >
                          {COUNTRY_CODES.map((code) => (
                            <option key={code} value={code}>
                              {t(COUNTRIES[code])}
                            </option>
                          ))}
                        </select>
                        <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-muted">
                          <ChevronIcon width={16} height={16} className="rotate-90" />
                        </span>
                      </div>,
                      "col-span-2",
                    )}
                  </div>
                  {editing !== "identity" && buttons}
                </div>
              ) : (
                <Rows
                  rows={[
                    [t("Alamat"), initial.addressLine],
                    [t("Kota"), initial.city],
                    [t("Kode pos"), initial.postcode],
                    [
                      t("Negara"),
                      <span key="negara" className="inline-flex items-center gap-2">
                        <Flag code={initial.country} />
                        <span className="self-baseline">{t(COUNTRIES[initial.country])}</span>
                      </span>,
                    ],
                  ]}
                />
              )}
            </PartCard>
          </>
        )}
      </form>
    </div>
  );
}

type PartCardProps = { part: Part; title: string; Icon: ComponentType<{ width: number; height: number }>; action: ReactNode; note: ReactNode; children: ReactNode };

function PartCard({ part, title, Icon, action, note, children }: PartCardProps) {
  return (
    <section aria-labelledby={`judul-${part}`} className="card scroll-mb-28 scroll-mt-4 p-5 md:scroll-mb-6 md:scroll-mt-24 md:p-6">
      <header className="flex min-h-10 items-center gap-3">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <Icon width={20} height={20} />
        </span>
        <h2 id={`judul-${part}`} tabIndex={-1} className="flex-1 font-display text-base font-semibold outline-none!">
          {title}
        </h2>
        {action}
      </header>
      <div className="mt-4 flex flex-col gap-4">
        {note}
        {children}
      </div>
    </section>
  );
}

function Rows({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="-mb-3 divide-y divide-line border-t border-line">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline justify-between gap-6 py-3 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
          <dt className="shrink-0 text-sm text-muted">{label}</dt>
          <dd className="min-w-0 wrap-anywhere text-right text-sm font-medium sm:text-left">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
