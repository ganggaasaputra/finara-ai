"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon, LockIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

/** Kolom password dengan tombol lihat/sembunyikan. */
export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  hint,
  required,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  required?: boolean;
}) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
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
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
