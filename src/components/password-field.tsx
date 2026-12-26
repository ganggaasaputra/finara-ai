"use client";

import { useState } from "react";
import { CheckIcon, EyeIcon, EyeOffIcon, LockIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

/** Kolom password dengan tombol lihat/sembunyikan. */
export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  hint,
  hintTone = "muted",
  required,
  autoFocus,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  /** ok = syarat sudah terpenuhi (centang hijau), error = perlu diperbaiki. */
  hintTone?: "muted" | "ok" | "error";
  required?: boolean;
  autoFocus?: boolean;
}) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="field">
        <LockIcon width={20} height={20} />
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          autoFocus={autoFocus}
          className="input pr-12"
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? t("Sembunyikan password") : t("Tampilkan password")}
          aria-pressed={shown}
          className="absolute inset-y-0 right-1 grid w-11 place-items-center rounded-full text-muted hover:text-ink"
        >
          {shown ? <EyeOffIcon width={20} height={20} /> : <EyeIcon width={20} height={20} />}
        </button>
      </div>
      {hint && (
        <p className={`flex items-center gap-1 text-xs transition-colors ${hintTone === "ok" ? "text-gain" : hintTone === "error" ? "text-over" : "text-muted"}`}>
          {hintTone === "ok" && <CheckIcon width={14} height={14} />}
          {hint}
        </p>
      )}
    </div>
  );
}
